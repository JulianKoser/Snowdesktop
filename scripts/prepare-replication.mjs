import fs from 'node:fs';
import {localDB} from './local-db.mjs';
import {snapshotTables} from '../portable/data-snapshot.js';
const db=localDB();const manifest={};
for(const table of snapshotTables){const rows=(await db.prepare(`PRAGMA table_info(${table})`).all()).results;manifest[table]={columns:rows.map(r=>r.name),keys:rows.filter(r=>r.pk).sort((a,b)=>a.pk-b.pk).map(r=>r.name)};if(!manifest[table].keys.length)throw Error('Missing replication identity: '+table);}
fs.writeFileSync('portable/replication-manifest.json',JSON.stringify(manifest,null,2)+'\n');
