import {replicationManifest,validateChange,changeDisposition} from './replication-schema.js';
const q=x=>'"'+x+'"';
export async function applyChange(DB,event){
 validateChange(event);
 const {table_name:table,entity_key:key}=event;
 const state=await DB.prepare('SELECT * FROM snow_sync_entities WHERE table_name=? AND entity_key=?').bind(table,key).first();
 const disposition=changeDisposition(state,event);
 if(disposition==='duplicate')return disposition;
 if(disposition!=='apply'){
  await DB.prepare('INSERT INTO snow_sync_conflicts(table_name,entity_key,incoming_json,detected_at) VALUES (?,?,?,?) ON CONFLICT(table_name,entity_key) DO UPDATE SET incoming_json=excluded.incoming_json,detected_at=excluded.detected_at').bind(table,key,JSON.stringify(event),new Date().toISOString()).run();
  return disposition;
 }
 const m=replicationManifest[table],keys=JSON.parse(key),guard=crypto.randomUUID();
 const statements=[
  DB.prepare('UPDATE snow_sync_control SET applying=1 WHERE id=1'),
  DB.prepare('INSERT INTO snow_sync_guard(id,valid) SELECT ?,CASE WHEN COALESCE((SELECT local_version FROM snow_sync_entities WHERE table_name=? AND entity_key=?),0)=? AND COALESCE((SELECT peer_version FROM snow_sync_entities WHERE table_name=? AND entity_key=?),0)=? THEN 1 ELSE 0 END').bind(guard,table,key,state?.local_version||0,table,key,state?.peer_version||0)
 ];
 if(event.deleted)statements.push(DB.prepare(`DELETE FROM ${q(table)} WHERE ${m.keys.map(k=>q(k)+'=?').join(' AND ')}`).bind(...keys));
 else{
  const row=JSON.parse(event.row_json),columns=Object.keys(row),updates=columns.filter(k=>!m.keys.includes(k));
  statements.push(DB.prepare(`INSERT INTO ${q(table)} (${columns.map(q).join(',')}) VALUES (${columns.map(()=>'?').join(',')}) ON CONFLICT(${m.keys.map(q).join(',')}) DO ${updates.length?'UPDATE SET '+updates.map(k=>q(k)+'=excluded.'+q(k)).join(','):'NOTHING'}`).bind(...columns.map(k=>row[k])));
 }
 statements.push(DB.prepare('INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES (?,?,?,?,?) ON CONFLICT(table_name,entity_key) DO UPDATE SET peer_version=excluded.peer_version,deleted=excluded.deleted').bind(table,key,state?.local_version||0,event.local_version,event.deleted),DB.prepare('DELETE FROM snow_sync_guard WHERE id=?').bind(guard),DB.prepare('UPDATE snow_sync_control SET applying=0 WHERE id=1'));
 await DB.batch(statements);
 return 'applied';
}
export async function transferPending(source,target,{limit=10}={}){
 if(!Number.isInteger(limit)||limit<1||limit>25)throw Error('Invalid batch limit');
 let transferred=0;
 // One row per read avoids large D1 result responses, including source-code history.
 for(let i=0;i<limit;i++){
  const event=await source.prepare('SELECT * FROM snow_sync_outbox ORDER BY seq LIMIT 1').first();if(!event)return {transferred,status:'caught-up'};
  const result=await applyChange(target,event);
  if(!['applied','duplicate'].includes(result))return {transferred,status:result};
  // A concurrent local write replaces seq; never acknowledge that newer change.
  await source.prepare('DELETE FROM snow_sync_outbox WHERE table_name=? AND entity_key=? AND seq=?').bind(event.table_name,event.entity_key,event.seq).run();transferred++;
 }
 return {transferred,status:'pending'};
}
