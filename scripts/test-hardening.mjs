import assert from 'node:assert/strict';
import {localDB} from './local-db.mjs';
import {newsRoute} from '../worker/news.js';
const worker=(await import('../dist/server/index.js')).default;
const env={DB:localDB(),OWNER_EMAIL:'owner@test.invalid'},base='https://snow.test';
const owner={'oai-authenticated-user-id':'test-owner','oai-authenticated-user-email':'owner@test.invalid'};
for(const body of [null,[],[{}],false,'string',123]){
 const r=await worker.fetch(new Request(base+'/api/auth/register/options',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify(body)}),env);assert.equal(r.status,400,'JSON object required');
}
const large=await worker.fetch(new Request(base+'/api/auth/login/options',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({padding:'x'.repeat(50000)})}),env);assert.equal(large.status,413,'auth payload limited before processing');
const invalid=await worker.fetch(new Request(base+'/functions/%zz'),env);assert.equal(invalid.status,400,'bad percent escapes are client errors');
for(const path of ['/app.js','/account.css','/favicon.svg','/assets/leon-profile.jpeg']){
 const r=await worker.fetch(new Request(base+path),{DB:{prepare(){throw Error('public static asset must not read database')}}});assert.equal(r.status,200,path);const etag=r.headers.get('etag');assert(etag);assert.equal((await worker.fetch(new Request(base+path,{headers:{'if-none-match':etag}}),env)).status,304);const head=await worker.fetch(new Request(base+path,{method:'HEAD'}),env);assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
 if(path.endsWith('.svg'))assert.equal(r.headers.get('content-type'),'image/svg+xml');
}
assert.equal((await worker.fetch(new Request(base+'/editor.js',{headers:{'if-none-match':'*'}}),env)).status,403,'ETag does not bypass private asset authorization');
for(const origin of ['https://127.0.0.1','https://localhost','https://service.local','https://example.com:8443','https://example.com/path','https://user:pass@example.com']){
 const r=await worker.fetch(new Request(base+'/api/editor/connection',{method:'POST',headers:{...owner,origin:base,'content-type':'application/json'},body:JSON.stringify({origin})}),env);assert.equal(r.status,400,origin);
}
assert.equal((await env.DB.prepare('PRAGMA table_info(auth_sessions)').all()).results.length,3,'base session schema stays compatible with previous source version');
const originalFetch=globalThis.fetch;
let fetched=0;
const source={id:'audit-source',name:'Test Source',feed:'https://www.apple.com/newsroom/rss-feed.rss',enabled:true,banner:true,newsroom:true};
const settings={bannerEnabled:true,roomEnabled:true,sources:[source]};
try{
 globalThis.fetch=async()=>{fetched++;await new Promise(resolve=>setTimeout(resolve,10));return new Response('<rss><channel><item><title>Apple update</title><link>https://www.apple.com/newsroom/test/</link><pubDate>Mon, 02 Nov 2026 12:00:00 GMT</pubDate></item></channel></rss>');};
 const results=await Promise.all(Array.from({length:12},(_,i)=>newsRoute(new Request(base+'/api/news?channel='+(i%2?'banner':'newsroom')),settings)));assert(results.every(r=>r.status===200));assert.equal(fetched,1,'concurrent banner/newsroom calls share one upstream request');
 const failures={...settings,sources:[{...source,id:'audit-failure',feed:'https://www.apple.com/newsroom/unavailable.rss'}]};globalThis.fetch=async()=>{fetched++;throw Error('unavailable');};
 const before=fetched;for(let i=0;i<3;i++)assert.equal((await newsRoute(new Request(base+'/api/news'),failures)).status,502);assert.equal(fetched-before,1,'brief negative cache prevents retry storm');
}finally{globalThis.fetch=originalFetch;}
console.log('Hardening passed: malformed/oversized payloads, invalid paths, public assets without database work, ETags, HEAD, private asset guards, safe origin input and coalesced news requests.');
