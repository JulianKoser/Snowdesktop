import assert from 'node:assert/strict';
import {localDB} from './local-db.mjs';
import {hash,cleanupAuth} from '../worker/passkeys.js';
const {default:worker}=await import('../dist/server/index.js');
const DB=localDB(),env={DB},origin='https://snow.test';
await DB.prepare('UPDATE auth_policy SET primary_origin=?').bind(origin).run();
let serial=0;
async function seed(role='visitor',age=0,lastSeen=null){
 const id='pk:security-'+(++serial),token=serial.toString(16).padStart(64,'0'),digest=await hash(token),stamp=Date.now();
 await DB.prepare('INSERT INTO auth_users (id,name,role,active,created_at,updated_at) VALUES (?,?,?,1,?,?)').bind(id,id,role,new Date().toISOString(),new Date().toISOString()).run();
 await DB.prepare('INSERT INTO auth_sessions VALUES (?,?,?)').bind(digest,id,stamp+8*3600000).run();
 await DB.prepare('INSERT INTO auth_session_meta VALUES (?,0,?,?)').bind(digest,stamp-age,origin).run();
 if(lastSeen!==null)await DB.prepare('INSERT INTO auth_session_activity VALUES (?,?)').bind(digest,stamp-lastSeen).run();
 return {id,token,digest};
}
async function call(user,path='/api/auth/account',body,extra={}){const r=await worker.fetch(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie:user?'__Host-snow-session='+user.token:'',...extra,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);return {status:r.status,data:await r.json()};}
assert.equal((await call(await seed('visitor',31*60000))).data.user,null,'idle visitor rejected');
assert.equal((await call(await seed('editor',16*60000))).data.user,null,'idle developer rejected');
assert.equal((await call(await seed('editor',61*60000,0))).data.user,null,'active developer still expires after one hour');
const active=await seed('visitor',40*60000,2*60000);assert.equal((await call(active)).data.user.id,active.id);
assert((await DB.prepare('SELECT last_seen FROM auth_session_activity WHERE hash=?').bind(active.digest).first()).last_seen>Date.now()-5000,'activity refreshed');
assert.equal((await call(active,'/api/auth/account',undefined,{'sec-fetch-site':'cross-site'})).status,403);
const other=await seed();
for(const [id,age]of [[active.id,0],[active.id,31*86400000],[other.id,0]])await DB.prepare('INSERT INTO auth_security_events (user_id,action,created_at) VALUES (?,?,?)').bind(id,'login',Date.now()-age).run();
const events=(await call(active)).data.securityEvents;assert.equal(events.length,1);assert.deepEqual(Object.keys(events[0]).sort(),['action','created_at','id','read']);
assert.equal((await DB.prepare('SELECT COUNT(*) n FROM auth_security_events').first()).n,2,'old events removed, other account retained');
const ip='192.0.2.123';await call(null,'/api/auth/login/options',{}, {'cf-connecting-ip':ip});
const limit=await DB.prepare('SELECT * FROM auth_limits').first();const bucket=Math.floor(Date.now()/600000);
assert.notEqual(limit.key,await hash(`${ip}:login:${bucket}`),'not an enumerable unsalted IP hash');
assert(!JSON.stringify(limit).includes(ip));
const secret=await DB.prepare('SELECT * FROM auth_rate_secrets').first();assert.equal(secret.secret.length,64);assert(secret.expires<=Date.now()+600000);
await DB.prepare('UPDATE auth_rate_secrets SET expires=0').run();await DB.prepare('UPDATE auth_limits SET expires=0').run();await cleanupAuth(env);
assert.equal((await DB.prepare('SELECT COUNT(*) n FROM auth_rate_secrets').first()).n,0);assert.equal((await DB.prepare('SELECT COUNT(*) n FROM auth_limits').first()).n,0);
for(let i=0;i<61;i++){const r=await call(null,'/api/auth/login/options',{}, {'cf-connecting-ip':'192.0.2.45'});assert.equal(r.status,i<60?200:429);}
// Device summaries are stored per session without retaining raw user-agent strings.
const deviceUser=await seed('visitor');
const deviceToken=deviceUser.token;
const deviceLogin=await worker.fetch(new Request(origin+'/api/auth/login/options',{method:'POST',headers:{origin,'content-type':'application/json','user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1','cf-connecting-ip':'192.0.2.90'},body:'{}'}),env);
assert.equal(deviceLogin.status,200);
const storedDevice=await DB.prepare('SELECT device FROM auth_session_meta WHERE hash=?').bind(deviceUser.digest).first();
assert.equal(storedDevice.device,'Unbekanntes Gerät','seeded historical session retains safe default');
assert.doesNotMatch(JSON.stringify(storedDevice),/Mozilla|AppleWebKit|Safari\\/604/);
console.log('Session security passed: idle and absolute expiry, activity, cross-site rejection, private events, retention, secret-keyed rate limits and throttling.');
