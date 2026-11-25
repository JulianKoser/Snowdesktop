// Verify design persistence, scope, draft privacy and the rendered responses.
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {localDB} from './local-db.mjs';
import {normalizeDesign,validSelector} from '../web/design-rules.js';

const env={DB:localDB(),OWNER_EMAIL:'studio@example.test'};
const origin='https://studio.example.test';
const owner={origin,'content-type':'application/json','oai-authenticated-user-id':'local-owner','oai-authenticated-user-email':env.OWNER_EMAIL};
const request=(path,headers={},body)=>worker.fetch(new Request(origin+path,{
  headers, ...(body?{method:'POST',body:JSON.stringify(body)}:{})
}),env);
const config=(await (await request('/api/editor',owner)).json()).config;
const rule={name:'Museum headings',scope:'museum',target:'heading',viewport:'mobile',enabled:true,selector:'',styles:{color:'#005599','font-size':25}};
config.designRules=[rule];
const css=html=>html.match(/<style id="snowdesktop-design">([\s\S]*?)<\/style>/)?.[1]||'';
for(const bad of ['h1{color:red}', '.card,', '</style>', 'a[href]'])assert.equal(validSelector(bad),false);
assert.throws(()=>normalizeDesign([{...rule,styles:{color:'url(https://invalid.example)'}}]));
assert.throws(()=>normalizeDesign([{...rule,styles:{padding:-2}}]));
assert.equal((await request('/api/editor/save',owner,{revision:0,config})).status,200);
const draft='/museum?preview=1&revision=1&inspect=1';
let page=await (await request(draft,owner)).text();
assert.match(css(page),/@media \(max-width:600px\)/);
assert.match(css(page),/#005599!important/);assert.match(page,/src="\/design-picker.js"/);
assert.equal(css(await (await request(draft)).text()),'');
assert.equal(css(await (await request('/museum')).text()),'');
assert.equal(css(await (await request('/forum?preview=1&revision=1',owner)).text()),'');
assert.equal((await request('/api/editor/publish',owner,{revision:1,config})).status,200);
assert.match(css(await (await request('/museum')).text()),/font-size:25px/);
config.designRules=[{...rule,scope:'all',target:'custom',selector:'.sidebar button, h2',viewport:'all'}];
assert.equal((await request('/api/editor/publish',owner,{revision:2,config})).status,200);
for(const path of ['/','/account','/forum','/forum/classic','/museum','/functions/ipod','/updates','/snowos']){
 const response=await request(path);assert.equal(response.status,200,path);
 assert.match(css(await response.text()),/\.sidebar button/,path);
}
assert.match(css(await (await request(draft,owner)).text()),/@media/);
assert.equal((await request('/api/editor/publish',{}, {revision:3,config})).status,403);
console.log('Design rules passed draft isolation, exact preview, publication, scope, responsive CSS and input validation.');
