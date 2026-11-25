import manifest from './replication-manifest.json' with {type:'json'};
export const replicatedTables=Object.freeze(Object.keys(manifest));
export {manifest as replicationManifest};
const quote=x=>'"'+x+'"';
export function sqliteReplicationSchema(){
 const sql=[
 `CREATE TABLE IF NOT EXISTS snow_sync_guard (id TEXT PRIMARY KEY, valid INTEGER NOT NULL CHECK(valid=1))`,
 `CREATE TABLE IF NOT EXISTS snow_sync_control (id INTEGER PRIMARY KEY CHECK(id=1), origin TEXT NOT NULL CHECK(origin IN ('work','neon')), clock INTEGER NOT NULL DEFAULT 0, applying INTEGER NOT NULL DEFAULT 0 CHECK(applying IN (0,1)))`,
 `INSERT OR IGNORE INTO snow_sync_control(id,origin) VALUES (1,'work')`,
 `CREATE TABLE IF NOT EXISTS snow_sync_entities (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, local_version INTEGER NOT NULL DEFAULT 0, peer_version INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(table_name,entity_key))`,
 `CREATE TABLE IF NOT EXISTS snow_sync_outbox (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, seq INTEGER NOT NULL UNIQUE, local_version INTEGER NOT NULL, peer_version INTEGER NOT NULL, deleted INTEGER NOT NULL CHECK(deleted IN (0,1)), row_json TEXT, PRIMARY KEY(table_name,entity_key))`,
 `CREATE INDEX IF NOT EXISTS snow_sync_outbox_seq ON snow_sync_outbox(seq)`,
 `CREATE TABLE IF NOT EXISTS snow_sync_conflicts (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, incoming_json TEXT NOT NULL, detected_at TEXT NOT NULL, PRIMARY KEY(table_name,entity_key))`
 ];
 for(const [table,m]of Object.entries(manifest)){
  for(const action of ['INSERT','UPDATE','DELETE']){
   const ref=action==='DELETE'?'OLD':'NEW';
   const key=`json_array(${m.keys.map(k=>`${ref}.${quote(k)}`).join(',')})`;
   const columns=m.columns.filter(k=>table!=='auth_domains'||!['token_hash','expires'].includes(k));
   const row=`json_object(${columns.flatMap(k=>["'"+k+"'",`${ref}.${quote(k)}`]).join(',')})`;
   const deleted=action==='DELETE'?'1':table==='auth_domains'?'CASE WHEN NEW.verified_at IS NULL THEN 1 ELSE 0 END':'0';
   const data=action==='DELETE'?'NULL':table==='auth_domains'?`CASE WHEN NEW.verified_at IS NULL THEN NULL ELSE ${row} END`:row;
   sql.push(`CREATE TRIGGER IF NOT EXISTS snow_sync_${table}_${action.toLowerCase()} AFTER ${action} ON ${quote(table)} WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('${table}',${key},1,0,${deleted}) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,${data} FROM snow_sync_entities WHERE table_name='${table}' AND entity_key=${key} ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END`);
  }
  sql.push(`CREATE TRIGGER IF NOT EXISTS snow_sync_${table}_identity BEFORE UPDATE ON ${quote(table)} WHEN ${m.keys.map(k=>`OLD.${quote(k)} IS NOT NEW.${quote(k)}`).join(' OR ')} BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END`);
 }
 return sql;
}
// Transport validation and causal comparison are shared by both replicas.
export function validateChange(event){
 const m=manifest[event?.table_name];if(!m)throw Error('Unknown replication table');
 if(!Number.isSafeInteger(event.seq)||event.seq<1||!Number.isSafeInteger(event.local_version)||event.local_version<1||!Number.isSafeInteger(event.peer_version)||event.peer_version<0||![0,1].includes(event.deleted))throw Error('Invalid replication version');
 const keys=JSON.parse(event.entity_key);if(!Array.isArray(keys)||keys.length!==m.keys.length||keys.some(k=>typeof k!=='string'&&!(typeof k==='number'&&Number.isSafeInteger(k))))throw Error('Invalid replication identity');
 if(event.deleted){if(event.row_json!==null)throw Error('Tombstone must not retain record');return event;}
 const row=JSON.parse(event.row_json);if(!row||Array.isArray(row)||typeof row!=='object')throw Error('Invalid record');
 const expected=m.columns.filter(k=>event.table_name!=='auth_domains'||!['token_hash','expires'].includes(k));
 if(Object.keys(row).length!==expected.length||expected.some(k=>!Object.hasOwn(row,k))||Object.values(row).some(v=>v!==null&&typeof v!=='string'&&!(typeof v==='number'&&Number.isSafeInteger(v))))throw Error('Invalid record columns');
 if(m.keys.some((k,i)=>row[k]!==keys[i]))throw Error('Record identity mismatch');
 return event;
}
export function changeDisposition(local,event){
 validateChange(event);
 const state=local||{local_version:0,peer_version:0};
 if(event.local_version<=state.peer_version)return 'duplicate';
 if(event.peer_version>state.local_version)return 'missing-history';
 if(event.peer_version<state.local_version)return 'conflict';
 return 'apply';
}
export function postgresReplicationSchema(){
 const sql=[
 `CREATE TABLE IF NOT EXISTS snow_sync_guard (id TEXT PRIMARY KEY, valid BIGINT NOT NULL CHECK(valid=1))`,
 `CREATE TABLE IF NOT EXISTS snow_sync_control (id BIGINT PRIMARY KEY CHECK(id=1), origin TEXT NOT NULL CHECK(origin IN ('work','neon')), clock BIGINT NOT NULL DEFAULT 0, applying BIGINT NOT NULL DEFAULT 0 CHECK(applying IN (0,1)))`,
 `INSERT INTO snow_sync_control(id,origin) VALUES (1,'neon') ON CONFLICT DO NOTHING`,
 `CREATE TABLE IF NOT EXISTS snow_sync_entities (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, local_version BIGINT NOT NULL DEFAULT 0, peer_version BIGINT NOT NULL DEFAULT 0, deleted BIGINT NOT NULL DEFAULT 0, PRIMARY KEY(table_name,entity_key))`,
 `CREATE TABLE IF NOT EXISTS snow_sync_outbox (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, seq BIGINT NOT NULL UNIQUE, local_version BIGINT NOT NULL, peer_version BIGINT NOT NULL, deleted BIGINT NOT NULL CHECK(deleted IN (0,1)), row_json TEXT, PRIMARY KEY(table_name,entity_key))`,
 `CREATE INDEX IF NOT EXISTS snow_sync_outbox_seq ON snow_sync_outbox(seq)`,
 `CREATE TABLE IF NOT EXISTS snow_sync_conflicts (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, incoming_json TEXT NOT NULL, detected_at TEXT NOT NULL, PRIMARY KEY(table_name,entity_key))`
 ];
 for(const [table,m]of Object.entries(manifest)){
  const key=`concat('[',concat_ws(',',${m.keys.map(k=>`to_json(r.${quote(k)})::text`).join(',')}),']')`;
  const row=table==='auth_domains'?`(to_jsonb(r)-'token_hash'-'expires')::text`:'row_to_json(r)::text';
  const deleted=table==='auth_domains'?`TG_OP='DELETE' OR r.verified_at IS NULL`:`TG_OP='DELETE'`;
  sql.push(`CREATE OR REPLACE FUNCTION snow_sync_capture_${table}() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r ${quote(table)}%ROWTYPE; k TEXT; d BIGINT; payload TEXT; tick BIGINT;
BEGIN
 IF TG_OP='UPDATE' AND (${m.keys.map(k=>`OLD.${quote(k)} IS DISTINCT FROM NEW.${quote(k)}`).join(' OR ')}) THEN RAISE EXCEPTION 'Replication identity is immutable'; END IF;
 IF (SELECT applying FROM snow_sync_control WHERE id=1)=1 THEN RETURN NULL; END IF;
 IF TG_OP='DELETE' THEN r:=OLD; ELSE r:=NEW; END IF;
 k:=${key}; IF ${deleted} THEN d:=1;payload:=NULL;ELSE d:=0;payload:=${row};END IF;
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1 RETURNING clock INTO tick;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('${table}',k,1,0,d) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=snow_sync_entities.local_version+1,deleted=EXCLUDED.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,tick,local_version,peer_version,deleted,payload FROM snow_sync_entities WHERE table_name='${table}' AND entity_key=k ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=EXCLUDED.seq,local_version=EXCLUDED.local_version,peer_version=EXCLUDED.peer_version,deleted=EXCLUDED.deleted,row_json=EXCLUDED.row_json;
 RETURN NULL;
END $$`);
  sql.push(`CREATE TRIGGER snow_sync_${table}_change AFTER INSERT OR UPDATE OR DELETE ON ${quote(table)} FOR EACH ROW EXECUTE FUNCTION snow_sync_capture_${table}()`);
 }
 return sql;
}
