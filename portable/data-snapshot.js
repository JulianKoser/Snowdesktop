// MARK: Complete durable application data; never migrate live authentication tokens.
export const snapshotTables=Object.freeze([
 'site_versions','site_team','site_owner_identity','site_operations','site_audit',
 'site_backups','site_source_versions','auth_users','auth_credentials','auth_policy',
 'auth_domains','app_connection','account_settings','forum_profiles','forum_posts',
 'forum_votes','forum_follows','forum_reports','forum_moderators','forum_sanctions',
 'forum_moderation_log','auth_security_events'
]);
export const excludedTables=Object.freeze(['auth_sessions','auth_session_meta','auth_session_activity',
 'auth_challenges','auth_limits','auth_rate_secrets','native_app_tokens','site_locks']);
export async function dataSnapshot(DB){
 // D1 batch executes these reads in one transaction. Refuse oversized exports, never truncate.
 const results=await DB.batch(snapshotTables.map(table=>DB.prepare(table==='auth_domains'
  ? 'SELECT origin,verified_at,created_by FROM auth_domains WHERE verified_at IS NOT NULL LIMIT 10001'
  : `SELECT * FROM ${table} LIMIT 10001`)));
 const tables={};
 for(let i=0;i<snapshotTables.length;i++){
  const rows=results[i]?.results;
  if(!Array.isArray(rows)||rows.length>10000)throw Object.assign(Error('Datenexport zu groß oder unvollständig. Bitte serverseitigen Transfer verwenden.'),{status:413});
  tables[snapshotTables[i]]=rows;
 }
 const snapshot={format:'snowdestop-data-v1',createdAt:new Date().toISOString(),tables,excludedTables};
 if(new TextEncoder().encode(JSON.stringify(snapshot)).byteLength>20*1024*1024)throw Object.assign(Error('Datenexport über 20 MB. Bitte serverseitigen Transfer verwenden.'),{status:413});
 return snapshot;
}
