import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {snapshotTables} from '../portable/data-snapshot.js';
import {postgresSchema} from './prepare-postgres-schema.mjs';

// MARK: One transaction into a new database. Never replace an existing application.
export function importStatements(snapshot){
 if(snapshot?.format!=='snowdestop-data-v1'||!snapshot.tables||
  Object.keys(snapshot.tables).length!==snapshotTables.length||
  snapshotTables.some(table=>!Array.isArray(snapshot.tables[table])))throw Error('Incomplete data snapshot');
 const schema=postgresSchema();
 const statements=[{sql:`DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name IN (${snapshotTables.map(t=>`'${t}'`).join(',')})) THEN RAISE EXCEPTION 'Destination already contains application tables'; END IF; END $$`,args:[]},
  ...schema.map(sql=>({sql,args:[]})),{sql:'DELETE FROM auth_policy',args:[]}];
 for(const table of snapshotTables){
  if(snapshot.tables[table].length>10000)throw Error('Snapshot exceeds row limit');
  for(const row of snapshot.tables[table]){
   if(!row||typeof row!=='object'||Array.isArray(row))throw Error('Invalid row');
   const columns=Object.keys(row);
   if(!columns.length||columns.some(c=>!/^[_a-z][_a-z0-9]*$/.test(c)))throw Error('Invalid column');
   if(table==='auth_domains'&&columns.some(c=>!['origin','verified_at','created_by'].includes(c)))throw Error('Domain confirmation secrets must not be imported');
   const args=columns.map(c=>row[c]);
   if(args.some(v=>v!==null&&typeof v!=='string'&&!(typeof v==='number'&&Number.isSafeInteger(v))))throw Error('Invalid cell value');
   statements.push({sql:`INSERT INTO "${table}" (${columns.map(c=>`"${c}"`).join(',')}) VALUES (${columns.map((_,i)=>'$'+(i+1)).join(',')})`,args});
  }
 }
 for(const table of ['site_audit','site_backups','forum_moderation_log','auth_security_events']){
  statements.push({sql:`SELECT setval(pg_get_serial_sequence('${table}','id'),GREATEST(COALESCE(MAX(id),0),1),COALESCE(MAX(id),0)>0) FROM ${table}`,args:[]});
 }
 return statements;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  if(!process.argv[2]||!process.env.DATABASE_URL)throw Error('Provide snapshot path and DATABASE_URL through the protected environment');
  const file=fs.readFileSync(process.argv[2]);if(file.length>20*1024*1024)throw Error('Snapshot exceeds size limit');
  const url=new URL(process.env.DATABASE_URL);
  if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname.endsWith('.neon.tech'))throw Error('Expected Neon connection');
  const snapshot=JSON.parse(file),statements=importStatements(snapshot);
  const {neon}=await import('@neondatabase/serverless');const sql=neon(process.env.DATABASE_URL);
  await sql.transaction(statements.map(s=>sql.query(s.sql,s.args)),{isolationMode:'Serializable'});
  console.log('Data import committed. Verify both hosts before enabling shared database access.');
 }catch{
  // Database exceptions can contain row contents or connection details. Never print them.
  console.error('Import failed. Check the protected connection, snapshot, and empty destination. No partial transaction was committed.');process.exitCode=1;
 }
}
