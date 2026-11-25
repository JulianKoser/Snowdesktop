import assert from 'node:assert/strict';
import {localDB} from './local-db.mjs';
import {forumRoute} from '../worker/forum.js';
const DB=localDB(),env={DB};
const get=async path=>{const response=await forumRoute(new Request('https://snow.test/api/forum/'+path),env,{owner:false},()=>{});assert.equal(response.status,200);return response.json()};
assert.deepEqual((await get('threads')).stats,{questions:0,solved:0});
await DB.prepare('INSERT INTO forum_profiles (user_id,handle,created_at) VALUES (?,?,?)').bind('test-user','Tester','2026-01-01').run();
assert.deepEqual((await get('profile?handle=Tester')).stats,{posts:0,questions:0,answers:0,solutions:0});
for(const [id,parent,hidden,accepted] of [['q1',null,0,'a1'],['q2',null,0,null],['a1','q1',0,null],['hidden',null,1,'a1']]){
 await DB.prepare('INSERT INTO forum_posts (id,parent_id,user_id,body,hidden,accepted_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)').bind(id,parent,'test-user','Test content',hidden,accepted,'2026-01-01','2026-01-01').run();
}
const threads=await get('threads');assert.equal(threads.threads.length,2);assert.deepEqual(threads.stats,{questions:2,solved:1});
const profile=await get('profile?handle=Tester');assert.equal(profile.posts.length,3);assert.deepEqual(profile.stats,{posts:3,questions:2,answers:1,solutions:1});
assert.equal((await get('threads?filter=solved')).threads.length,1);
console.log('Forum list and profile statistics pass, including empty and hidden posts.');
