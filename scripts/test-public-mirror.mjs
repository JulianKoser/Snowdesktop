import assert from 'node:assert/strict';
import {publicResponse,sourceOrigin} from '../portable/public-mirror.js';
let calls=0;
const fetcher=async(url,options)=>{calls++;assert.equal(url.origin,sourceOrigin);assert.equal(url.searchParams.has('preview'),false);assert.deepEqual(options.headers,{Accept:'*/*'});return Response.json({ok:true},{headers:{'Set-Cookie':'must-not-leak=1'}})};
const request=(path,method='GET')=>new Request('https://mirror.test'+path,{method,headers:{cookie:'private','authorization':'Bearer private','oai-authenticated-user-id':'spoof'}});
const live=await publicResponse(request('/api/content?preview=1'),fetcher);assert.equal(live.status,200);assert.equal(live.headers.get('set-cookie'),null);
assert.equal((await publicResponse(request('/api/editor/export.zip'),fetcher)).status,404);
assert.equal((await publicResponse(request('/api/forum/post','POST'),fetcher)).status,405);
assert.equal((await publicResponse(request('/account'),fetcher)).headers.get('location'),sourceOrigin+'/account');
assert.equal((await (await publicResponse(request('/api/session'),fetcher)).json()).signedIn,false);
assert.equal(calls,1);
const applePayload={services:[
 {serviceName:'iCloud Mail',events:[{eventStatus:'ongoing'}]},
 {serviceName:'App Store',events:[{eventStatus:'resolved'}]}
]};
const apple=await publicResponse(request('/api/apple-status'),async(url,options)=>{
 assert.equal(url.href,'https://www.apple.com/support/systemstatus/data/system_status_en_US.js');
 assert.equal(options.redirect,'error');
 return new Response(JSON.stringify(applePayload),{status:200});
});
assert.equal(apple.status,200);
assert.deepEqual((await apple.json()).active,[{serviceName:'iCloud Mail',eventStatus:'ongoing'}]);
const appleHead=await publicResponse(request('/api/apple-status','HEAD'),async()=>{throw Error('cached HEAD must not refetch')});
assert.equal(appleHead.status,200);
const offline=async()=>{throw Error('offline')};
assert.equal((await publicResponse(request('/'),offline)).status,200);
assert.equal((await publicResponse(request('/api/forum/threads'),offline)).status,503);
assert.equal((await publicResponse(request('/functions/removed'),async()=>new Response('Gone',{status:404}))).status,404);
assert.equal((await publicResponse(request('/'),async()=>new Response('Maintenance',{status:503}))).status,503);
console.log('Public deployment passed: fixed upstream, no credentials forwarded, private routes blocked, writes blocked, original-origin login, snapshot fallback, no stale community records.');
