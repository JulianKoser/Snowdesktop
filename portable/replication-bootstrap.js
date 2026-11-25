import {replicatedTables,replicationManifest} from './replication-schema.js';
import {applyChange} from './replication-engine.js';
// Restartable initial copy. The live journal remains authoritative for concurrent changes.
// The destination must remain closed to application writes until verification completes.
export async function bootstrapStep(source,target,{limit=3}={}){
 if(!Number.isInteger(limit)||limit<1||limit>5)throw Error('Invalid bootstrap limit');
 let state=await source.prepare('SELECT * FROM snow_sync_bootstrap WHERE id=1').first();
 if(!state)throw Error('Missing bootstrap state');
 if(state.phase!=='copying')return {phase:state.phase,copied:state.copied};
 const control=await target.prepare('SELECT origin FROM snow_sync_control WHERE id=1').first();if(control?.origin!=='neon')throw Error('Wrong replica');
 for(let count=0;count<limit;count++){
  if(state.table_index>=replicatedTables.length){await source.prepare("UPDATE snow_sync_bootstrap SET phase='catchup' WHERE id=1").run();return {phase:'catchup',copied:state.copied};}
  const table=replicatedTables[state.table_index],m=replicationManifest[table];
  const candidate=await source.prepare(`SELECT rowid AS __sync_rowid,${m.keys.map(k=>'"'+k+'"').join(',')} FROM "${table}" WHERE rowid>? ORDER BY rowid LIMIT 1`).bind(state.after_rowid).first();
  if(!candidate){state.table_index++;state.after_rowid=0;await source.prepare('UPDATE snow_sync_bootstrap SET table_index=?,after_rowid=0 WHERE id=1').bind(state.table_index).run();continue;}
  const key=JSON.stringify(m.keys.map(k=>candidate[k]));
  const batch=await source.batch([
   source.prepare('INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES (?,?,1,0,0) ON CONFLICT(table_name,entity_key) DO NOTHING').bind(table,key),
   source.prepare(`SELECT * FROM "${table}" WHERE rowid=?`).bind(candidate.__sync_rowid),
   source.prepare('SELECT * FROM snow_sync_entities WHERE table_name=? AND entity_key=?').bind(table,key)
  ]);
  const row=batch[1].results[0],version=batch[2].results[0];
  if(row){
   const deleted=table==='auth_domains'&&!row.verified_at?1:0;
   if(table==='auth_domains'){delete row.token_hash;delete row.expires;}
   const result=await applyChange(target,{table_name:table,entity_key:key,seq:1,local_version:version.local_version,peer_version:version.peer_version,deleted,row_json:deleted?null:JSON.stringify(row)});
   if(!['applied','duplicate'].includes(result))throw Error('Bootstrap conflict');
   state.copied++;
  }
  state.after_rowid=candidate.__sync_rowid;
  await source.prepare('UPDATE snow_sync_bootstrap SET after_rowid=?,copied=? WHERE id=1').bind(state.after_rowid,state.copied).run();
 }
 return {phase:'copying',table:replicatedTables[state.table_index]||null,copied:state.copied};
}
