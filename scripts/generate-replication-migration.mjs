import fs from 'node:fs';
import {sqliteReplicationSchema} from '../portable/replication-schema.js';
fs.writeFileSync('drizzle/0010_replication_journal.sql',sqliteReplicationSchema().map(s=>s+';').join('\n--> statement-breakpoint\n')+'\n');
