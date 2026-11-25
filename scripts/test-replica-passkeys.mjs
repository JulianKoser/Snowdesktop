import {groupSchema} from '../portable/replication-groups.js';
import assert from 'node:assert/strict';import {localDB} from './local-db.mjs';import fs from 'node:fs';import {generateKeyPairSync,sign as nodeSign} from 'node:crypto';
const DB=localDB(),env={DB,OWNER_EMAIL:'owner@test.invalid',AUTH_MODE:'passkey-only',SNOW_LOCAL_PASSKEYS:'1',SNOW_TRUSTED_REPLICA_ORIGIN:'https://snow.example',SNOW_REPLICATION_MODE:'bidirectional'};const worker=(await import('../dist/server/index.js')).default,base='https://snow.example';
await DB.prepare('UPDATE auth_policy SET primary_origin=? WHERE id=1').bind('https://work.example').run();
for(const sql of groupSchema('sqlite'))await DB.prepare(sql).run();
let jar='';const owner={'oai-authenticated-user-id':'test-owner','oai-authenticated-user-email':'owner@test.invalid'};
async function call(path,body,auth={},cookies=jar,origin=base,requestBase=base){const r=await worker.fetch(new Request(requestBase+path,{method:body===undefined?'GET':'POST',headers:{...auth,...(cookies?{cookie:cookies}:{}),...(body===undefined?{}:{origin,'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);const d=await r.json();for(const c of r.headers.getSetCookie()){const part=c.split(';')[0],key=part.split('=')[0];jar=jar.split('; ').filter(x=>x&&!x.startsWith(key+'=')).concat(part).join('; ');}return {r,d};}
const b64=v=>Buffer.from(v).toString('base64url');
function cbor(v){function header(m,n){if(n<24)return Buffer.from([m*32+n]);if(n<256)return Buffer.from([m*32+24,n]);if(n<65536)return Buffer.from([m*32+25,n>>8,n&255]);throw Error('test cbor length');}if(typeof v==='number')return v>=0?header(0,v):header(1,-1-v);if(typeof v==='string'){const b=Buffer.from(v);return Buffer.concat([header(3,b.length),b]);}if(v instanceof Uint8Array){return Buffer.concat([header(2,v.length),v]);}if(v instanceof Map){return Buffer.concat([header(5,v.size),...[...v].flatMap(([k,val])=>[cbor(k),cbor(val)])]);}return cbor(new Map(Object.entries(v)));}
const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),jwk=publicKey.export({format:'jwk'});const id=crypto.getRandomValues(new Uint8Array(32)),cose=cbor(new Map([[1,2],[3,-7],[-1,1],[-2,Buffer.from(jwk.x,'base64url')],[-3,Buffer.from(jwk.y,'base64url')]]));
const rpHash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('snow.example')));
function registration(options,origin=base,keyId=id){const clientDataJSON=b64(JSON.stringify({type:'webauthn.create',challenge:options.challenge,origin}));const authData=Buffer.concat([rpHash,Buffer.from([0x45,0,0,0,0]),Buffer.alloc(16),Buffer.from([0,32]),keyId,cose]);return {id:b64(keyId),rawId:b64(keyId),type:'public-key',response:{clientDataJSON,attestationObject:b64(cbor({fmt:'none',attStmt:{},authData})),transports:['internal']},clientExtensionResults:{},authenticatorAttachment:'platform'};}
function authentication(options,flags=5,origin=base,counter=1){const cd=Buffer.from(JSON.stringify({type:'webauthn.get',challenge:options.challenge,origin})),ad=Buffer.concat([rpHash,Buffer.from([flags,0,0,0,counter])]),digest=Buffer.from(awaitDigest(cd));return {id:b64(id),rawId:b64(id),type:'public-key',response:{clientDataJSON:b64(cd),authenticatorData:b64(ad),signature:b64(nodeSign('sha256',Buffer.concat([ad,digest]),privateKey)),userHandle:null},clientExtensionResults:{}};}
// SHA helper for synchronous authenticator fixture.
import {createHash} from 'node:crypto';function awaitDigest(b){return createHash('sha256').update(b).digest();}

let q=await call('/api/auth/register/options',{});assert.equal(q.r.status,200,JSON.stringify(q.d));assert.equal(q.d.rp.id,'snow.example');
let verified=await call('/api/auth/register/verify',registration(q.d));assert.equal(verified.r.status,200,JSON.stringify(verified.d));assert.equal(verified.d.role,'visitor');
jar='';q=await call('/api/auth/login/options',{});assert.equal(q.d.rpId,'snow.example');verified=await call('/api/auth/login/verify',authentication(q.d));assert.equal(verified.r.status,200,JSON.stringify(verified.d));
assert.equal((await call('/api/auth/account')).d.localPasskeys,true);
const keyName=await call('/api/auth/credential/name',{id:b64(id),label:'My device'});assert.equal(keyName.r.status,200);
assert.equal((await call('/api/auth/account')).d.credentials[0].label,'My device');
const issued=await call('/api/auth/recovery/issue',{});assert.equal(issued.r.status,200);assert.equal(issued.d.origin,base);
jar='';
const recover=await call('/api/auth/recovery/options',{code:issued.d.code});assert.equal(recover.r.status,200);
const secondId=crypto.getRandomValues(new Uint8Array(32));
const recovered=await call('/api/auth/recovery/verify',registration(recover.d,base,secondId));assert.equal(recovered.r.status,200,JSON.stringify(recovered.d));
const restored=await call('/api/auth/account');assert.equal(restored.d.credentials.length,2);assert.equal(restored.d.recovery.configured,false);
const notification=restored.d.securityEvents.find(e=>e.action==='account-recovered');assert(notification && !notification.read);
await call('/api/auth/security/read',{throughId:notification.id});assert((await call('/api/auth/account')).d.securityEvents.find(e=>e.id===notification.id).read);
const restoredJar=jar;jar='';assert.equal((await call('/api/auth/recovery/options',{code:issued.d.code})).r.status,400);jar=restoredJar;
q=await call('/api/auth/login/options',{related:true});assert.equal(q.d.rpId,'work.example');
assert.equal((await call('/api/auth/login/verify',authentication(q.d))).r.status,400);
assert.equal((await call('/api/auth/login/options',{}, {},'', 'https://evil.example')).r.status,403);
assert((await DB.prepare('SELECT MIN(id) n FROM auth_security_events').first()).n>=1000000);
q=await call('/api/auth/login/options',{related:true},{},'','https://work.example','https://work.example');assert.equal(q.d.rpId,'snow.example','reciprocal enrollment');
console.log('Independent local passkey registration and login, reciprocal enrollment options, origin binding and challenge binding passed.');
