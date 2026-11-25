import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {localDB} from './local-db.mjs';
import {postgresSchema} from './prepare-postgres-schema.mjs';
import {postgresReplicationSchema} from '../portable/replication-schema.js';
import {postgresDB} from '../portable/postgres-db.js';
import {groupSchema,groupedDB,transferGroup} from '../portable/replication-groups.js';
const pg=new PGlite();
try{
 for(const sql of [...postgresSchema(),...postgresReplicationSchema(),...groupSchema('postgres')])await pg.exec(sql);
 const remote=postgresDB((sql,args)=>pg.query(sql,args),statements=>pg.transaction(async tx=>{const result=[];for(const s of statements)result.push(await tx.query(s.sql,s.args));return result}));
 const local=localDB();for(const sql of groupSchema('sqlite'))await local.prepare(sql).run();
 const work=groupedDB(local),neon=groupedDB(remote);
 await work.batch([
 work.prepare("INSERT INTO auth_users(id,name,role,created_at,updated_at) VALUES ('pk:test','Test','visitor','now','now')"),
 work.prepare("INSERT INTO forum_profiles VALUES ('pk:test','Test','now')"),
 work.prepare("INSERT INTO forum_posts(id,user_id,title,body,created_at,updated_at) VALUES ('post','pk:test','Title','Work post','now','now')"),
 work.prepare("UPDATE forum_profiles SET handle='Test2' WHERE user_id='pk:test'")]);
 assert.equal((await local.prepare('SELECT COUNT(DISTINCT group_id) n FROM snow_sync_journal').first()).n,1);
 await assert.rejects(transferGroup(local,{prepare(){throw Error('offline')}}));
 assert.equal((await transferGroup(local,remote)).transferred,4);
 assert.equal((await remote.prepare("SELECT handle FROM forum_profiles WHERE user_id='pk:test'").first()).handle,'Test2');
 assert.equal((await remote.prepare('SELECT COUNT(*) n FROM snow_sync_journal').first()).n,0);
 await neon.prepare("UPDATE forum_posts SET body='Neon edit' WHERE id='post'").run();
 assert.equal((await transferGroup(remote,local)).transferred,1);
 assert.equal((await local.prepare("SELECT body FROM forum_posts WHERE id='post'").first()).body,'Neon edit');
 await assert.rejects(work.batch([work.prepare("UPDATE forum_posts SET body='rollback' WHERE id='post'"),work.prepare("INSERT INTO forum_profiles VALUES ('pk:test','Duplicate','now')")]));
 assert.equal((await local.prepare('SELECT COUNT(*) n FROM snow_sync_journal').first()).n,0);
 for(const db of [work,neon])await db.prepare("INSERT INTO auth_security_events(user_id,action,created_at) VALUES ('pk:test','login',1794500000000)").run();
 const a=(await local.prepare('SELECT id FROM auth_security_events').first()).id,b=(await remote.prepare('SELECT id FROM auth_security_events').first()).id;
 assert(a>=1000000&&a%2===0);assert(b>=1000000&&b%2===1);
 await transferGroup(local,remote);await transferGroup(remote,local);
 assert.equal((await local.prepare('SELECT COUNT(*) n FROM auth_security_events').first()).n,2);
 await work.prepare("INSERT INTO auth_credentials(id,user_id,public_key,counter,transports,created_at) VALUES ('key','pk:test','key',0,'[]','now')").run();await transferGroup(local,remote);
 await work.prepare("UPDATE auth_credentials SET counter=4,last_used_at='2026-11-13T01:00:00Z' WHERE id='key'").run();await neon.prepare("UPDATE auth_credentials SET counter=5,last_used_at='2026-11-13T02:00:00Z' WHERE id='key'").run();
 await transferGroup(local,remote);await transferGroup(remote,local);
 for(const db of [local,remote])assert.equal((await db.prepare("SELECT counter FROM auth_credentials WHERE id='key'").first()).counter,5);
 await work.prepare("UPDATE forum_posts SET body='local conflict' WHERE id='post'").run();await neon.prepare("UPDATE forum_posts SET body='remote conflict' WHERE id='post'").run();
 assert.equal((await transferGroup(local,remote)).status,'conflict');assert.equal((await transferGroup(remote,local)).status,'conflict');
 assert.equal((await local.prepare("SELECT body FROM forum_posts WHERE id='post'").first()).body,'local conflict');
 console.log('Grouped replication passed: atomic related rows, bidirectional transfer, offline retry, rollback, disjoint audit IDs, credential counter convergence, conflict preservation.');
}finally{await pg.close()}
