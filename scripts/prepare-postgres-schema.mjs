import fs from 'node:fs';
import {postgresSQL} from '../portable/postgres-db.js';
export function postgresSchema(){
 const journal=JSON.parse(fs.readFileSync('drizzle/meta/_journal.json','utf8'));
 const statements=[];
 for(const migration of journal.entries){
  if(['0010_replication_journal','0011_replication_bootstrap','0012_replication_groups','0014_snow_community_capture'].includes(migration.tag))continue; // SQLite triggers are installed separately per database dialect.
  const text=fs.readFileSync('drizzle/'+migration.tag+'.sql','utf8').replace(/--> statement-breakpoint/g,'');
  for(let sql of text.split(';').map(s=>s.trim()).filter(Boolean)){
   sql=sql.replace(/`/g,'"').replace(/INTEGER PRIMARY KEY AUTOINCREMENT/gi,'BIGSERIAL PRIMARY KEY').replace(/\binteger\b/gi,'BIGINT').replace(/\s+COLLATE NOCASE/gi,'');
   statements.push(postgresSQL(sql));
  }
 }
 statements.push('CREATE UNIQUE INDEX forum_profiles_handle_casefold ON forum_profiles (lower(handle))');
 return statements;
}
if(process.argv[1]?.endsWith('prepare-postgres-schema.mjs')){
 fs.mkdirSync('dist/portable',{recursive:true});fs.writeFileSync('dist/portable/postgres-schema.sql',postgresSchema().join(';\n')+';\n');
 console.log('Prepared PostgreSQL schema. No database was modified.');
}
