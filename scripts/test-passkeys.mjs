import assert from 'node:assert/strict';import {localDB} from './local-db.mjs';import fs from 'node:fs';import {generateKeyPairSync,sign as nodeSign} from 'node:crypto';
const DB=localDB(),env={DB,OWNER_EMAIL:'owner@test.invalid'};const {hash}=await import('../worker/passkeys.js');const worker=(await import('../dist/server/index.js')).default,base='https://snow.test';
await DB.prepare('UPDATE auth_policy SET primary_origin=? WHERE id=1').bind(base).run();
let jar='';const owner={'oai-authenticated-user-id':'test-owner','oai-authenticated-user-email':'owner@test.invalid'};
async function call(path,body,auth={},cookies=jar,origin=base,requestBase=base){const r=await worker.fetch(new Request(requestBase+path,{method:body===undefined?'GET':'POST',headers:{...auth,...(cookies?{cookie:cookies}:{}),...(body===undefined?{}:{origin,'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);const d=await r.json();for(const c of r.headers.getSetCookie()){const part=c.split(';')[0],key=part.split('=')[0];jar=jar.split('; ').filter(x=>x&&!x.startsWith(key+'=')).concat(part).join('; ');}return {r,d};}
const b64=v=>Buffer.from(v).toString('base64url');
function cbor(v){function header(m,n){if(n<24)return Buffer.from([m*32+n]);if(n<256)return Buffer.from([m*32+24,n]);if(n<65536)return Buffer.from([m*32+25,n>>8,n&255]);throw Error('test cbor length');}if(typeof v==='number')return v>=0?header(0,v):header(1,-1-v);if(typeof v==='string'){const b=Buffer.from(v);return Buffer.concat([header(3,b.length),b]);}if(v instanceof Uint8Array){return Buffer.concat([header(2,v.length),v]);}if(v instanceof Map){return Buffer.concat([header(5,v.size),...[...v].flatMap(([k,val])=>[cbor(k),cbor(val)])]);}return cbor(new Map(Object.entries(v)));}
const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),jwk=publicKey.export({format:'jwk'});const id=crypto.getRandomValues(new Uint8Array(32)),cose=cbor(new Map([[1,2],[3,-7],[-1,1],[-2,Buffer.from(jwk.x,'base64url')],[-3,Buffer.from(jwk.y,'base64url')]]));
const rpHash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('snow.test')));
function registration(options,origin=base){const clientDataJSON=b64(JSON.stringify({type:'webauthn.create',challenge:options.challenge,origin}));const authData=Buffer.concat([rpHash,Buffer.from([0x45,0,0,0,0]),Buffer.alloc(16),Buffer.from([0,32]),id,cose]);return {id:b64(id),rawId:b64(id),type:'public-key',response:{clientDataJSON,attestationObject:b64(cbor({fmt:'none',attStmt:{},authData})),transports:['internal']},clientExtensionResults:{},authenticatorAttachment:'platform'};}
function authentication(options,flags=5,origin=base,counter=1){const cd=Buffer.from(JSON.stringify({type:'webauthn.get',challenge:options.challenge,origin})),ad=Buffer.concat([rpHash,Buffer.from([flags,0,0,0,counter])]),digest=Buffer.from(awaitDigest(cd));return {id:b64(id),rawId:b64(id),type:'public-key',response:{clientDataJSON:b64(cd),authenticatorData:b64(ad),signature:b64(nodeSign('sha256',Buffer.concat([ad,digest]),privateKey)),userHandle:null},clientExtensionResults:{}};}
// SHA helper for synchronous authenticator fixture.
import {createHash} from 'node:crypto';function awaitDigest(b){return createHash('sha256').update(b).digest();}
assert.equal((await call('/api/editor/passkeys')).r.status,403);
assert.equal((await call('/api/auth/register/options',{name:'Tester'},{},'', 'https://evil.invalid')).r.status,403);
let q=await call('/api/auth/register/options',{name:'Freund'});assert.equal(q.r.status,200);const reg=registration(q.d);let verified=await call('/api/auth/register/verify',reg);assert.equal(verified.r.status,200,JSON.stringify(verified.d));assert.equal(verified.d.role,'visitor');const uid=verified.d.id,visitorJar=jar;
assert.equal((await call('/api/editor')).r.status,403);
assert.equal((await call('/api/auth/register/verify',reg)).r.status,400,'challenge cannot be replayed');
// Adding a key cannot reuse freshness that expired while the device dialog was open.
q=await call('/api/auth/register/options',{});
await DB.prepare('UPDATE auth_session_meta SET authenticated_at=? WHERE hash IN (SELECT hash FROM auth_sessions WHERE user_id=?)').bind(Date.now()-360000,uid).run();
assert.equal((await call('/api/auth/register/verify',registration(q.d))).r.status,428);
await DB.prepare('UPDATE auth_session_meta SET authenticated_at=? WHERE hash IN (SELECT hash FROM auth_sessions WHERE user_id=?)').bind(Date.now(),uid).run();
assert.equal((await call('/api/editor/passkeys',{id:uid,role:'owner'},owner,'')).r.status,400,'cannot grant owner via public admin request');
assert.equal((await call('/api/editor/passkeys',{id:uid,role:'editor'},owner,'')).r.status,200);
assert.equal((await call('/api/session',undefined,{},visitorJar)).d.signedIn,false,'role change invalidates old sessions');
jar='';q=await call('/api/auth/login/options',{});const assertion=authentication(q.d);verified=await call('/api/auth/login/verify',assertion,{'user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1'});assert.equal(verified.r.status,200,JSON.stringify(verified.d));let sess=(await call('/api/session')).d;assert(sess.canEdit&&!sess.owner&&!sess.canPublish);
const sessionToken=jar.split('; ').find(x=>x.startsWith('__Host-snow-session='))?.split('=')[1];assert(sessionToken);
const deviceMeta=await DB.prepare('SELECT device FROM auth_session_meta WHERE hash=?').bind(await hash(sessionToken)).first();
assert.equal(deviceMeta.device,'iPhone · Safari','session stores only a coarse device/browser label');assert.doesNotMatch(deviceMeta.device,/Mozilla|AppleWebKit|Version\\//);assert.equal((await call('/api/editor/passkeys')).r.status,403);
assert.equal((await call('/api/auth/login/verify',assertion)).r.status,400,'authentication replay rejected');
q=await call('/api/auth/login/options',{});const wrongHandle=authentication(q.d,5,base,2);wrongHandle.response.userHandle=b64('pk:another-account');assert.equal((await call('/api/auth/login/verify',wrongHandle)).r.status,401,'user handle must match the credential owner');
const limited=await DB.prepare('SELECT MAX(expires) expires FROM auth_sessions WHERE user_id=?').bind(uid).first();assert(limited.expires<=Date.now()+3600000,'developer sessions capped at one hour');

assert.equal((await call('/api/auth/credential/revoke',{id:b64(id)})).r.status,400,'last credential retained');
q=await call('/api/auth/login/options',{});assert.equal((await call('/api/auth/login/verify',authentication(q.d,1))).r.status,401,'user verification mandatory');
q=await call('/api/auth/login/options',{});assert.equal((await call('/api/auth/login/verify',authentication(q.d,5,'https://evil.invalid'))).r.status,401,'origin bound');
// Sensitive credential changes need a recently verified passkey.
await DB.prepare('UPDATE auth_session_meta SET authenticated_at=? WHERE hash IN (SELECT hash FROM auth_sessions WHERE user_id=?)').bind(Date.now()-600000,uid).run();
assert.equal((await call('/api/auth/register/options',{name:'Zusatz'})).r.status,428);
await DB.prepare('UPDATE auth_session_meta SET authenticated_at=? WHERE hash IN (SELECT hash FROM auth_sessions WHERE user_id=?)').bind(Date.now(),uid).run();
// A connection URL alone never grants a related origin permission to use passkeys.
const target='https://new.example',primaryJar=jar;
assert.equal((await call('/api/auth/login/options',{}, {},'',target,target)).r.status,403);
const prepared=await call('/api/editor/auth-domains',{action:'prepare',origin:target},owner,'');assert.equal(prepared.r.status,200,JSON.stringify(prepared.d));
const token=new URLSearchParams(new URL(prepared.d.activationURL).hash.slice(1)).get('snow-domain-token');
assert.equal((await call('/api/auth/domain/activate',{token}, {},'',base,base)).r.status,400,'activation bound to destination origin');
assert.equal((await call('/api/auth/domain/activate',{token}, {},'',target,target)).r.status,200);
assert.equal((await call('/api/auth/domain/activate',{token}, {},'',target,target)).r.status,400,'activation token single use');
let wellKnown=await call('/.well-known/webauthn');assert(wellKnown.d.origins.includes(target));
assert.equal((await call('/api/session',undefined,{},primaryJar,target,target)).d.signedIn,false,'sessions cannot cross origins');
jar='';q=await call('/api/auth/login/options',{}, {},'',target,target);assert.equal(q.d.rpId,'snow.test','RP ID stays on original domain');
verified=await call('/api/auth/login/verify',authentication(q.d,5,target,2),{},jar,target,target);assert.equal(verified.r.status,200,JSON.stringify(verified.d));const targetJar=jar;
assert((await call('/api/session',undefined,{},targetJar,target,target)).d.canEdit,'same key authenticates without re-registration');
assert.equal((await call('/api/session',undefined,{},targetJar,base,base)).d.signedIn,false,'target session not accepted on primary');
await call('/api/editor/auth-domains',{action:'revoke',origin:target},owner,'');assert.equal((await call('/api/session',undefined,{},targetJar,target,target)).d.signedIn,false);
assert.equal((await call('/api/auth/login/options',{}, {},'',target,target)).r.status,403);
jar='';const userCount=(await DB.prepare('SELECT COUNT(*) n FROM auth_users').first()).n;
q=await call('/api/auth/register/options',{name:'Doppelter Schlüssel'});assert.equal((await call('/api/auth/register/verify',registration(q.d))).r.status,409);
assert.equal((await DB.prepare('SELECT COUNT(*) n FROM auth_users').first()).n,userCount,'failed registration rolls back user and credential together');
jar=primaryJar;
// Concurrent revocation must never remove the last remaining credential.
await DB.prepare('INSERT INTO auth_credentials (id,user_id,public_key,counter,transports,created_at) SELECT ?,user_id,public_key,counter,transports,created_at FROM auth_credentials WHERE id=?').bind('extra-credential',b64(id)).run();
const raced=await Promise.all([call('/api/auth/credential/revoke',{id:b64(id)}, {},primaryJar),call('/api/auth/credential/revoke',{id:'extra-credential'}, {},primaryJar)]);
assert(raced.some(x=>x.r.status===200));assert.equal((await DB.prepare('SELECT COUNT(*) n FROM auth_credentials WHERE user_id=?').bind(uid).first()).n,1,'one key is retained after concurrent deletion');

assert.equal((await call('/api/editor/connection',{origin:'http://bad.invalid'},owner,'')).r.status,400);
assert.equal((await call('/api/editor/connection',{origin:'https://new.example/app'},owner,'')).r.status,400);
assert.equal((await call('/api/editor/connection',{origin:'https://new.example'},owner,'')).r.status,200);
assert.equal((await call('/api/app-connection')).d.nativeAPI,'https://new.example/api/native');
await call('/api/editor/passkeys',{id:uid,role:'editor',active:false},owner,'');assert.equal((await call('/api/session',undefined,{},visitorJar)).d.signedIn,false);
jar='';q=await call('/api/auth/login/options',{});assert.equal((await call('/api/auth/login/verify',authentication(q.d))).r.status,401,'blocked account denied');
// An actual owner can provision an independent owner credential; anonymous callers cannot choose this role.
jar='';q=await call('/api/auth/register/options',{name:'Eigentümer',role:'owner'},owner);const state=await DB.prepare('SELECT document FROM auth_challenges WHERE challenge=?').bind(q.d.challenge).first();assert.equal(JSON.parse(state.document).role,'owner');
jar='';q=await call('/api/auth/register/options',{name:'Unberechtigt',role:'owner'});const anonState=await DB.prepare('SELECT document FROM auth_challenges WHERE challenge=?').bind(q.d.challenge).first();assert.equal(JSON.parse(anonState.document).role,'visitor');
console.log('Related-origin activation, cross-origin passkey reuse, session isolation, atomic registration, concurrent revocation and recent authentication passed.');
console.log('Passkey cryptographic registration and login passed; CSRF, UV, origin binding, replay, role escalation, revocation, blocked accounts and central connection validated.');
