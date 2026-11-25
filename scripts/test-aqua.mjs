import fs from 'node:fs';import assert from 'node:assert/strict';import {localDB} from './local-db.mjs';
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('dist/server/index.js')).toString('base64'));
const env={DB:localDB(),OWNER_EMAIL:'owner@test.local'},origin='https://test.local',headers={'oai-authenticated-user-id':'owner','oai-authenticated-user-email':env.OWNER_EMAIL,origin,'content-type':'application/json'};
const call=(path,body,h=headers)=>worker.fetch(new Request(origin+path,{headers:h,...(body?{method:'POST',body:JSON.stringify(body)}:{})}),env);
assert.equal((await call('/api/editor/source',null,{})).status,403);
const source=await (await call('/api/editor/source')).json();assert.ok(source.files['worker/index.js']);assert.ok(source.files['web/editor.html']);
assert.equal((await call('/api/editor/source',{revision:0,files:source.files})).status,200);
assert.equal((await call('/api/editor/source',{revision:0,files:source.files})).status,409);
assert.equal((await call('/api/editor/source',{revision:1,files:{...source.files,'../escape.js':'bad'}})).status,400);
assert.equal((await call('/api/editor/source',{revision:1,files:source.files},{...headers,origin:'https://evil.test'})).status,403);
assert.equal((await call('/api/internal/restore',{})).status,403);
env.PRIVATE_SERVICE_ACCESS='1';env.RESTORE_ENABLED='1';
if(!fs.existsSync('.sites-runtime/import.ndjson')){console.log('Passed source editor tests; backup import fixture unavailable.');process.exit(0)}
const rows=fs.readFileSync('.sites-runtime/import.ndjson','utf8').trim().split('\n').map(JSON.parse);for(const body of rows){const r=await call('/api/internal/restore',body);assert.equal(r.status,200,await r.clone().text())}
const content=await (await call('/api/content')).json();assert.equal(content.revision,253);assert.equal(content.config.banner.enabled,true);assert.ok(content.config.tabs.find(t=>t.id==='about').image.startsWith('media:'));
const about=await (await call('/functions/about')).text();assert.match(about,/data:image/);assert.doesNotMatch(about,/invalid.example/);
const stored=await env.DB.prepare('SELECT COUNT(*) AS n FROM site_versions').first();assert.equal(stored.n,253);
const maintenance=await (await call('/api/internal/maintenance',{})).json();assert.equal(maintenance.ok,true);
console.log('Passed: full-source ACL, persisted revisions, conflicts, traversal and CSRF rejection; all 253 versions restored; photo resolved; private scheduled maintenance.');
