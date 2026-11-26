import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {postgresTestDB} from './postgres-test-db.mjs';
export function localDB(file=':memory:') {
 if(process.env.SNOW_TEST_POSTGRES==='1'){if(file!==':memory:')throw Error('PostgreSQL tests require an isolated in-memory database');return postgresTestDB();}
 const db=new DatabaseSync(file);
 const exists=table=>!!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table);
 for(const [table,migration]of [['site_versions','0000_editor'],['site_team','0001_team'],['site_operations','0002_operations'],['forum_profiles','0004_forum'],['native_app_tokens','0005_native_access']])if(!exists(table))db.exec(fs.readFileSync('drizzle/'+migration+'.sql','utf8'));
 db.exec(fs.readFileSync('drizzle/0003_source.sql','utf8'));
 db.exec(fs.readFileSync('drizzle/0006_passkeys.sql','utf8'));
 const hardening=fs.readFileSync('drizzle/0007_auth_hardening.sql','utf8');
 if(!exists('auth_session_meta'))db.exec(db.prepare('PRAGMA table_info(auth_users)').all().some(c=>c.name==='auth_version')?hardening.replace(/ALTER TABLE auth_users[^;]+;/,''):hardening);
 if(!exists('account_settings'))db.exec(fs.readFileSync('drizzle/0008_community_accounts.sql','utf8'));
 if(!exists('auth_session_activity'))db.exec(fs.readFileSync('drizzle/0009_account_security.sql','utf8'));
 const sessionDeviceMigration=fs.readFileSync('drizzle/0015_session_device_details.sql','utf8');if(!db.prepare('PRAGMA table_info(auth_session_meta)').all().some(c=>c.name==='device'))db.exec(sessionDeviceMigration);
 if(!exists('snow_sync_control'))db.exec(fs.readFileSync('drizzle/0010_replication_journal.sql','utf8'));
 if(!exists('snow_sync_bootstrap'))db.exec(fs.readFileSync('drizzle/0011_replication_bootstrap.sql','utf8'));
 db.exec(fs.readFileSync('drizzle/0013_snow_community_secure.sql','utf8'));
 db.exec(fs.readFileSync('drizzle/0014_snow_community_capture.sql','utf8'));
 return {
  prepare(sql){let values=[];return {bind(...v){values=v;return this},async first(){return db.prepare(sql).get(...values)||null},async all(){return {results:db.prepare(sql).all(...values)}},_run(){const stmt=db.prepare(sql);if(stmt.columns().length)return {results:stmt.all(...values),meta:{changes:0}};const r=stmt.run(...values);return {results:[],meta:{changes:r.changes}}},async run(){return this._run()}}},
  async batch(statements){db.exec('BEGIN');try{const results=statements.map(s=>s._run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}
 };
}
