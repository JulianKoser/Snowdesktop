import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {localDB} from './local-db.mjs';
import {normalizeConfig,DEFAULT_CONFIG,publicConfig} from '../web/model.js';
import {compileProject} from '../worker/code-project.js';
const env={DB:localDB(),OWNER_EMAIL:'owner@test.local'},base='https://test.local';
async function call(path,body,owner=false){return worker.fetch(new Request(base+path,{method:body?'POST':'GET',headers:{...(owner?{'oai-authenticated-user-id':'owner','oai-authenticated-user-email':env.OWNER_EMAIL}:{}),...(body?{origin:base,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)}
assert.equal((await call('/api/editor/ipod-seed')).status,403);
const seed=await call('/api/editor/ipod-seed',null,true);assert.equal(seed.status,200);const {files}=await seed.json();assert.equal(files.length,3);
const config=normalizeConfig({...DEFAULT_CONFIG,ipod:{enabled:true,files}});
const source=compileProject(config.ipod,{});assert(source.includes('pointermove'));assert.equal(publicConfig(config).ipod.files.length,0);
const checked=await call('/api/editor/ipod-check',{config},true);assert.equal(checked.status,200,await checked.text());
assert.equal((await call('/functions/ipod?preview=1')).status,403);
await env.DB.prepare("INSERT INTO site_versions(revision,kind,document,created_at,author_id) VALUES (1,'draft',?,'now','owner')").bind(JSON.stringify(config)).run();
const preview=await call('/functions/ipod?preview=1&force=1&revision=1',null,true);assert.equal(preview.status,200);assert(preview.headers.get('content-security-policy').includes('sandbox allow-scripts'));assert(!preview.headers.get('content-security-policy').includes('allow-same-origin'));
const published=await call('/functions/ipod');assert.equal(published.status,200);assert(!(await published.text()).includes('__snowRequire'));
const invalid=structuredClone(config);invalid.ipod.files.push({path:'broken.js',content:'function ('});assert.equal((await call('/api/editor/ipod-check',{config:invalid},true)).status,400);
console.log('iPod editor passed: original seed, compile, syntax checks, authenticated preview, draft isolation, public source omission and opaque sandbox.');
