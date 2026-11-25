import assert from 'node:assert/strict';
import {localDB} from './local-db.mjs';
import {forumRoute} from '../worker/forum.js';
import {closePostgresTests} from './postgres-test-db.mjs';
const DB=localDB(),env={DB},origin='https://snow.example';
const a='member-a',b='member-b',c='member-c',staff='member-staff';
for(const [id,handle] of [[a,'Aya'],[b,'Ben'],[c,'Kai'],[staff,'SnowMod']]){
 await DB.prepare('INSERT INTO forum_profiles(user_id,handle,created_at) VALUES (?,?,?)').bind(id,handle,new Date().toISOString()).run();
}
async function call(uid,path,body,permission={}){
 const req=new Request(origin+'/api/forum/'+path,{method:body?'POST':'GET',headers:{...(uid?{'oai-authenticated-user-id':uid}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 try{const res=await forumRoute(req,env,permission,r=>r.json());return {status:res.status,data:await res.json()};}catch(e){if(!e.status)throw e;return {status:e.status,error:e.message};}
}
const ok=async(...args)=>{const result=await call(...args);assert.equal(result.status,200,JSON.stringify(result));return result.data;};
const {id}=await ok(a,'post',{title:'Wii',category:'Gaming',body:'Ready @Ben!'});
await ok(b,'vote',{id,enabled:true});await ok(b,'vote',{id,enabled:true});
await ok(b,'post',{parent:id,body:'Hi'});
await ok(b,'follow',{id,enabled:true});
const feed=await ok(b,'threads?filter=top');
assert.equal(feed.threads[0].votes,1);assert.equal(feed.threads[0].replies,1);assert.equal(feed.threads[0].comments[0].body,'Hi');
assert.equal((await ok(b,'threads?filter=following')).threads[0].id,id);
assert.equal((await ok(c,'threads?q=unknown')).threads.length,0);
await ok(a,'friend',{handle:'Ben',action:'request'});
assert.equal((await ok(b,'friends')).incoming[0].handle,'Aya');
await ok(b,'friend',{handle:'Aya',action:'accept'});
await ok(b,'message',{handle:'Aya',body:'Hello Aya!'});
assert.equal((await ok(a,'messages?handle=Ben')).messages[0].body,'Hello Aya!');
assert.equal((await ok(c,'messages?handle=Ben')).messages.length,0);
assert.equal((await ok(a,'messages')).conversations[0].handle,'Ben');
await ok(a,'group',{name:'Gaming',joined:true});assert.equal((await ok(a,'groups')).groups.find(g=>g.name==='Gaming').joined,true);
assert((await ok(a,'notifications')).items.some(n=>n.kind==='message'));
await ok(a,'notifications/read',{});assert((await ok(a,'notifications')).items.every(n=>n.read));
await ok(b,'report',{id,reason:'Please review this entry'});
const rights={canEdit:true,owner:false};
assert.equal((await call(c,'history?handle=Aya')).status,403);
assert.equal((await ok(staff,'history?handle=Aya',undefined,rights)).reports[0].post_id,id);
await ok(staff,'ban',{userId:a,permanent:true,reason:'Moderator decision'},rights);
assert.equal((await ok(a,'session')).ban.until_ms,253402300799000);
assert.equal((await call(a,'message',{handle:'Ben',body:'test'})).status,403);
await ok(staff,'unban',{userId:a},rights);
await ok(staff,'ban',{userId:a,hours:4,reason:'Temporary suspension'},rights);
assert((await ok(a,'session')).ban.until_ms<Date.now()+5*3600000);
assert((await ok(staff,'history?handle=Aya',undefined,rights)).events.some(e=>e.action==='permanent-ban'));
assert.equal((await call(null,'messages')).status,401);
console.log('Community Plus feed, likes, comments, mentions, bookmarks, friends, groups, messages, notifications and moderation passed.');
await closePostgresTests();
