import assert from 'node:assert/strict';
import {localDB} from './local-db.mjs';
import {hash} from '../worker/passkeys.js';
const {default:worker}=await import('../dist/server/index.js');
const DB=localDB(),env={DB},origin='https://snow.test',stamp=new Date().toISOString();
await DB.prepare('UPDATE auth_policy SET primary_origin=? WHERE id=1').bind(origin).run();
const users=['pk:private-a','pk:private-b','pk:owner'];
for(const [i,id]of users.entries()){
 await DB.prepare('INSERT INTO auth_users (id,name,role,active,created_at,updated_at) VALUES (?,?,?,1,?,?)').bind(id,'Gast-'+i,i===2?'owner':'visitor',stamp,stamp).run();
 await DB.prepare('INSERT INTO auth_credentials (id,user_id,public_key,transports,created_at) VALUES (?,?,?,?,?)').bind('credential-'+i,id,'public-test-key','[]',stamp).run();
}
async function addSession(uid,n,age=0){const token=n.repeat(64),h=await hash(token);await DB.prepare('INSERT INTO auth_sessions VALUES (?,?,?)').bind(h,uid,Date.now()+3600000).run();await DB.prepare('INSERT INTO auth_session_meta (hash,auth_version,authenticated_at,origin) VALUES (?,0,?,?)').bind(h,Date.now()-age,origin).run();return token;}
const a=await addSession(users[0],'a'),a2=await addSession(users[0],'b'),b=await addSession(users[1],'c'),o=await addSession(users[2],'d');
async function call(path,body,token=a,requestOrigin=origin){const r=await worker.fetch(new Request(origin+path,{method:body===undefined?'GET':'POST',headers:{cookie:token?'__Host-snow-session='+token:'',...(body===undefined?{}:{origin:requestOrigin,'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);return {r,d:await r.json()};}
const page=await worker.fetch(new Request(origin+'/account'),env);assert.equal(page.headers.get('X-Frame-Options'),'DENY');assert.match(page.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
const account=await call('/api/auth/account');assert.equal(account.d.user.id,users[0]);assert.equal(account.d.sessions.length,2);assert.equal(account.d.sessions.filter(s=>s.current).length,1);assert(!JSON.stringify(account.d).includes(await hash(a)));assert(!JSON.stringify(account.d).includes(a));
const other=(await call('/api/auth/account',undefined,b)).d.sessions[0];assert.equal((await call('/api/auth/session/revoke',{id:other.id})).r.status,404);
assert.equal((await call('/api/auth/profile',{name:'secret'},a,'https://evil.test')).r.status,403);
assert.equal((await call('/api/auth/export',{},'')).r.status,401);
assert.equal((await call('/api/auth/delete',{confirmation:'KONTO LÖSCHEN'},o)).r.status,409);
assert.equal((await call('/api/auth/delete',{confirmation:'yes'})).r.status,400);
await DB.prepare('UPDATE auth_session_meta SET authenticated_at=? WHERE hash=?').bind(Date.now()-600000,await hash(a)).run();
for(const path of ['/api/auth/profile','/api/auth/export','/api/auth/delete','/api/auth/session/revoke'])assert.equal((await call(path,{name:'Private',confirmation:'KONTO LÖSCHEN',id:other.id})).r.status,428,path+' requires fresh authentication');
await DB.prepare('UPDATE auth_session_meta SET authenticated_at=? WHERE hash=?').bind(Date.now(),await hash(a)).run();
assert.equal((await call('/api/auth/profile',{name:'\u202eFake'})).r.status,400);
assert.equal((await call('/api/auth/profile',{name:'Mondlicht'})).r.status,200);
assert.equal((await call('/api/auth/account')).d.user.name,'Mondlicht');
const extra=account.d.sessions.find(s=>!s.current);assert.equal((await call('/api/auth/session/revoke',{id:extra.id})).r.status,200);assert.equal((await call('/api/auth/account',undefined,a2)).d.user,null);assert.equal((await call('/api/auth/account',undefined,b)).d.user.id,users[1]);
let q=await call('/api/auth/login/options',{reauth:true});assert.deepEqual(q.d.allowCredentials.map(c=>c.id),['credential-0']);
const state=await DB.prepare('SELECT document FROM auth_challenges WHERE challenge=?').bind(q.d.challenge).first();assert.equal(JSON.parse(state.document).expectedUser,users[0]);
q=await call('/api/auth/register/options',{},'');assert.equal(q.r.status,200);assert.equal(q.d.attestation,'none');assert.match(q.d.user.displayName,/^Gast-[a-f0-9]{12}$/);
for(const [id,handle]of [[users[0],'Moon'],[users[1],'Sun']])await DB.prepare('INSERT INTO forum_profiles VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET handle=excluded.handle').bind(id,handle,stamp).run();
await DB.prepare("INSERT INTO forum_posts (id,user_id,title,body,image,created_at,updated_at) VALUES ('own',?,'Private question','private body','private image',?,?)").bind(users[0],stamp,stamp).run();
await DB.prepare("INSERT INTO forum_posts (id,parent_id,user_id,body,created_at,updated_at) VALUES ('reply','own',?,'another user reply',?,?)").bind(users[1],stamp,stamp).run();
await DB.prepare("INSERT INTO forum_votes VALUES ('own',?)").bind(users[1]).run();
await DB.prepare("INSERT INTO site_audit (created_at,actor,action,detail) VALUES (?,?,'test','{}')").bind(stamp,users[0]).run();
let exported=await call('/api/auth/export',{});assert.equal(exported.r.status,200);assert.equal(exported.r.headers.get('cache-control'),'no-store');assert.equal(exported.d.community.posts.length,1);assert.equal(exported.d.community.posts[0].body,'private body');assert(!JSON.stringify(exported.d).includes(await hash(a)));assert(!JSON.stringify(exported.d).includes('another user reply'));
const deleted=await call('/api/auth/delete',{confirmation:'KONTO LÖSCHEN'});assert.equal(deleted.r.status,200,JSON.stringify(deleted.d));
for(const table of ['auth_users','auth_credentials','auth_sessions','forum_profiles'])assert.equal((await DB.prepare('SELECT COUNT(*) n FROM '+table+' WHERE '+(table==='auth_users'?'id':'user_id')+'=?').bind(users[0]).first()).n,0);
assert.equal((await call('/api/auth/account')).d.user,null);assert.equal((await call('/api/auth/account',undefined,b)).d.user.id,users[1]);
const post=await DB.prepare("SELECT * FROM forum_posts WHERE id='own'").first();assert.equal(post.hidden,1);assert.equal(post.image,'');assert(!post.body.includes('private body'));assert.notEqual(post.user_id,users[0]);assert.equal((await DB.prepare("SELECT body FROM forum_posts WHERE id='reply'").first()).body,'another user reply');
assert.equal((await DB.prepare('SELECT COUNT(*) n FROM site_audit WHERE actor=?').bind(users[0]).first()).n,0);
console.log('Privacy account tests passed: pseudonymous registration, fresh authentication, CSRF, session ownership, export isolation, protected owner and transactional deletion.');
