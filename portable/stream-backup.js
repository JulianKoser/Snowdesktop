import {Zip,ZipDeflate,strToU8} from 'fflate';
import {snapshotTables,excludedTables} from './data-snapshot.js';
const histories={site_versions:'revision',site_backups:'id',site_source_versions:'revision'};
// Capture active records atomically; stream large history separately within captured bounds.
// This is an online backup, not an atomic migration snapshot. Importers must not silently
// treat it as v1; final migration requires a write freeze and validation.
export async function prepareStreamBackup(DB){
 const active=snapshotTables.filter(t=>!histories[t]);
 const historyNames=Object.keys(histories);
 const result=await DB.batch([
  ...active.map(t=>DB.prepare(t==='auth_domains'?'SELECT origin,verified_at,created_by FROM auth_domains WHERE verified_at IS NOT NULL LIMIT 10001':`SELECT * FROM ${t} LIMIT 10001`)),
  ...historyNames.map(t=>DB.prepare(`SELECT COUNT(*) AS n, COALESCE(MAX(${histories[t]}),0) AS high FROM ${t}`))
 ]);
 const tables={};for(let i=0;i<active.length;i++){const rows=result[i]?.results;if(!Array.isArray(rows)||rows.length>10000)throw Object.assign(Error('Aktive Daten überschreiten die Exportgrenze. Serverseitigen Transfer verwenden.'),{status:413});tables[active[i]]=rows;}
 if(strToU8(JSON.stringify(tables)).length>20*1024*1024)throw Object.assign(Error('Aktive Daten überschreiten 20 MB. Serverseitigen Transfer verwenden.'),{status:413});
 const bounds=Object.fromEntries(historyNames.map((t,i)=>[t,result[active.length+i].results[0]]));
 const createdAt=new Date().toISOString();
 async function* data(){
  yield strToU8(JSON.stringify({format:'snowdestop-data-v2',createdAt,consistency:'active-records-transaction; history-bounded-online',excludedTables}).slice(0,-1)+',"tables":{');
  let first=true;
  for(const table of snapshotTables){
   yield strToU8((first?'':',')+JSON.stringify(table)+':[');first=false;
   if(!histories[table])yield strToU8(JSON.stringify(tables[table]).slice(1,-1));
   else{
    const key=histories[table];let after=-1,count=0;
    while(true){const row=await DB.prepare(`SELECT * FROM ${table} WHERE ${key} > ? AND ${key} <= ? ORDER BY ${key} ASC LIMIT 1`).bind(after,bounds[table].high).first();if(!row)break;
     if(row[key]<=after)throw Error('Invalid history cursor');after=row[key];yield strToU8((count?',':'')+JSON.stringify(row));count++;
    }
    if(count!==bounds[table].n)throw Error('History changed during export. Retry the backup.');
   }
   yield strToU8(']');
  }
  yield strToU8('}}');
 }
 return {tables,data,createdAt,bounds};
}
// Backpressure limits database reads and compression to the consumer's download speed.
export function streamZip(files,data){
 const iterator=(async function*(){for(const [name,bytes]of Object.entries(files))yield {name,bytes,last:true};yield {name:'backup/data.json',start:true};for await(const bytes of data())yield {bytes};yield {bytes:new Uint8Array(),last:true};})();
 let queue=[],ended=false,current,zip;
 return new ReadableStream({
  start(){zip=new Zip((error,bytes,final)=>{if(error)throw error;if(bytes.length)queue.push(bytes);if(final)ended=true});},
  async pull(controller){try{while(!queue.length&&!ended){const item=await iterator.next();if(item.done){zip.end();break;}const v=item.value;if(v.name){current=new ZipDeflate(v.name,{level:1});zip.add(current);}if(v.bytes)current.push(v.bytes,!!v.last);}if(queue.length)controller.enqueue(queue.shift());else if(ended)controller.close();}catch(error){zip.terminate();await iterator.return();controller.error(Error('Backup download failed. No complete archive was produced.'));}},
  async cancel(){zip.terminate();queue=[];await iterator.return();}
 });
}
