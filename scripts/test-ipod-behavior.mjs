import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {normalizeConfig,DEFAULT_CONFIG,publicConfig} from '../web/model.js';
import {behaviorWorker} from '../worker/ipod-behavior.js';
import {validateCode} from '../worker/operations.js';
import worker from '../dist/server/index.js';
import {localDB} from './local-db.mjs';
const config=normalizeConfig({...structuredClone(DEFAULT_CONFIG),ipodBehavior:{enabled:true,code:'api.addMenu("Quiet",()=>{api.setVolume(.25);api.play(0)});'},tabs:[{id:'about',title:'Info',icon:'i',kind:'html',body:'<main><h1>Julian Köser</h1><section id="leon-hess-profile"><header>Leon Heß</header><div>Biography</div></section><p>SnowDesktop</p></main>'}]});
assert(!config.tabs[0].body.includes('Leon'));assert(config.tabs[0].body.includes('Julian'));assert(config.tabs[0].body.includes('SnowDesktop'));
assert.deepEqual(normalizeConfig(config),config);assert(!('ipodBehavior' in publicConfig(config)));validateCode(config);
let listener;const messages=[];vm.runInNewContext(behaviorWorker(config.ipodBehavior.code),{self:{},postMessage:d=>messages.push(d),addEventListener:(name,fn)=>listener=fn},{timeout:1000});
assert(messages.some(m=>m.type==='menu'&&m.title==='Quiet'));listener({data:{type:'menu',id:0}});assert(messages.some(m=>m.type==='volume'&&m.value===.25));assert(messages.some(m=>m.type==='play'&&m.value===0));
const env={DB:localDB()},ctx={waitUntil(){}};
for(const path of ['/functions/ipod','/functions/ipod-behavior.js']){const r=await worker.fetch(new Request('https://snow.test'+path),env,ctx);assert.equal(r.status,200);const text=await r.text();if(path.endsWith('.js'))assert(r.headers.get('content-security-policy').includes("connect-src 'none'"));else assert(text.includes('class="device"'));}
assert.equal((await worker.fetch(new Request('https://snow.test/functions/ipod-behavior.js?preview=1'),env,ctx)).status,403);
assert(fs.readFileSync('web/index.html','utf8').includes('width=980,viewport-fit=cover'));
console.log('Info removal, behavior API, fixed device, private preview and worker network policy pass.');
