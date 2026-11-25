// Generate SQL locally; no hosting writes or credentials are handled by this script.
import fs from 'node:fs';
import {normalizeConfig} from '../web/model.js';
const dir=process.argv[2]||'backup',out=process.argv[3]||'restore.sql';
const quote=v=>"'"+String(v).replaceAll("'","''")+"'";
const published=JSON.parse(fs.readFileSync(dir+'/published.json','utf8')),draft=JSON.parse(fs.readFileSync(dir+'/draft.json','utf8'));
const statements=['-- Import only into a new, migrated database. Use a fresh target only; existing version data aborts import.','CREATE TABLE snow_import_guard (n INTEGER CHECK(n=0));','INSERT INTO snow_import_guard SELECT COUNT(*) FROM site_versions;'];
let versions=[];
if(fs.existsSync(dir+'/history.ndjson'))versions=fs.readFileSync(dir+'/history.ndjson','utf8').split('\n').filter(Boolean).map(line=>JSON.parse(line));
const ids=new Set(versions.map(v=>v.revision));
for(const v of [published,draft])if(v.revision>0&&!ids.has(v.revision)){versions.push(v);ids.add(v.revision)}
// Preserve initial settings even when the source site had no saved revision.
if(!versions.length)versions.push({...published,revision:1,kind:'publish'});
versions.sort((a,b)=>a.revision-b.revision);
for(const v of versions){if(!Number.isSafeInteger(v.revision)||v.revision<1||!['draft','publish'].includes(v.kind))throw Error('Invalid version');const c=normalizeConfig(v.config),document=JSON.stringify(c);statements.push('INSERT INTO site_versions (revision,kind,document,created_at,author_id) VALUES ('+[v.revision,quote(v.kind),quote(''),quote(v.createdAt||new Date().toISOString()),quote('portable-import')].join(',')+');');for(let i=0;i<document.length;i+=8000)statements.push('UPDATE site_versions SET document = document || '+quote(document.slice(i,i+8000))+' WHERE revision = '+v.revision+';')}
if(fs.existsSync(dir+'/team.json'))for(const m of JSON.parse(fs.readFileSync(dir+'/team.json','utf8'))){if(!['editor','publisher'].includes(m.role)||typeof m.email!=='string')throw Error('Invalid team backup');statements.push('INSERT INTO site_team (email,role,active,created_at,updated_at,changed_by) VALUES ('+[quote(m.email),quote(m.role),m.active?1:0,quote(new Date().toISOString()),quote(new Date().toISOString()),quote('portable-import')].join(',')+');')}
statements.push('DROP TABLE snow_import_guard;');
fs.writeFileSync(out,statements.join('\n')+'\n',{mode:0o600});
console.log('Restore SQL written. Identity bindings and scheduled execution history were intentionally reset. Review before importing into an empty database.');
