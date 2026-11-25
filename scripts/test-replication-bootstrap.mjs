import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {localDB} from './local-db.mjs';
import {postgresSchema} from './prepare-postgres-schema.mjs';
import {postgresReplicationSchema} from '../portable/replication-schema.js';
import {postgresDB} from '../portable/postgres-db.js';
import {bootstrapStep} from '../portable/replication-bootstrap.js';
import {replicationCounts,verifyAccountRecords} from '../portable/replication-verification.js';
import {transferPending} from '../portable/replication-engine.js';
const pg=new PGlite();
try{
 for(const sql of [...postgresSchema(),...postgresReplicationSchema()])await pg.exec(sql);
 const remote=postgresDB((sql,args)=>pg.query(sql,args),statements=>pg.transaction(async tx=>{const out=[];for(const s of statements)out.push(await tx.query(s.sql,s.args));return out}));
 const local=localDB();
 await local.prepare('UPDATE snow_sync_control SET applying=1 WHERE id=1').run();
 await local.prepare("INSERT INTO auth_users(id,name,role,created_at,updated_at) VALUES ('pk:owner','Original','owner','now','now')").run();
 await local.prepare('UPDATE snow_sync_control SET applying=0 WHERE id=1').run();
 let result;for(let i=0;i<100;i++){result=await bootstrapStep(local,remote);if(result.phase==='catchup')break;}
 assert.equal(result.phase,'catchup');assert.equal((await remote.prepare("SELECT name FROM auth_users WHERE id='pk:owner'").first()).name,'Original');
 await local.prepare("UPDATE auth_users SET name='After initial copy' WHERE id='pk:owner'").run();
 assert.equal((await transferPending(local,remote)).status,'caught-up');assert.equal((await remote.prepare("SELECT name FROM auth_users WHERE id='pk:owner'").first()).name,'After initial copy');
 assert.ok((await replicationCounts(local,remote)).every(row=>row.equal));
 assert.ok((await verifyAccountRecords(local,remote)).every(row=>row.equal));
 await local.prepare("UPDATE auth_users SET name='Not yet synchronized' WHERE id='pk:owner'").run();
 assert.equal((await verifyAccountRecords(local,remote)).find(row=>row.table==='auth_users').equal,false);
 const before=await local.prepare('SELECT * FROM snow_sync_bootstrap').first();await bootstrapStep(local,remote);assert.deepEqual(await local.prepare('SELECT * FROM snow_sync_bootstrap').first(),before);
 console.log('Passed: pre-journal records copied, checkpoints persist, no repeat copy, later changes applied.');
}finally{await pg.close()}
