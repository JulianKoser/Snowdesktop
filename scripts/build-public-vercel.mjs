import fs from 'node:fs';
import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
import {WORK_ORIGIN as origin} from '../portable/site-origins.js';
const configResponse=await fetch(origin+'/api/content');if(!configResponse.ok)throw Error('Published content unavailable');
const config=await configResponse.json();
if(config.config.code.enabled)throw Error('Custom-code site needs a separately verified public deployment');
const paths=['/functions/ipod','/ipod.css','/ipod.js','/','/app.js','/model.js','/dock.js','/appearance.js','/localize.js','/localization.js','/translations-about.js','/translations-ui.js','/theme.css','/sakura.css','/assets/tokyo-sakura.webp','/assets/snow-fox.webp','/favicon.svg','/forum','/forum.js','/forum.css','/assets/leon-profile.jpeg',...config.config.tabs.filter(t=>t.enabled&&t.kind==='html'&&t.id!=='community').map(t=>'/functions/'+encodeURIComponent(t.id))];
const snapshots={'/api/content':{body:Buffer.from(JSON.stringify(config)).toString('base64'),headers:{'Content-Type':'application/json; charset=utf-8'}}};
for(const path of paths){
 const response=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Public snapshot unavailable: '+path);
 const headers={};for(const key of ['content-type','content-security-policy','x-frame-options','permissions-policy'])if(response.headers.has(key))headers[key]=response.headers.get(key);
 snapshots[path]={body:Buffer.from(await response.arrayBuffer()).toString('base64'),headers};
}
fs.writeFileSync('portable/public-mirror-data.json',JSON.stringify(snapshots));
const root='dist/vercel-public';fs.mkdirSync(root+'/api',{recursive:true});
await build({entryPoints:['portable/public-mirror.js'],bundle:true,platform:'node',format:'esm',target:'node24',outfile:root+'/api/site.mjs',minify:true,plugins:[{name:'compress-public-snapshot',setup(b){b.onLoad({filter:/public-mirror-data\.json$/},()=>({loader:'js',contents:`import {gunzipSync} from 'node:zlib'; export default JSON.parse(gunzipSync(Buffer.from('${gzipSync(Buffer.from(JSON.stringify(snapshots))).toString('base64')}','base64')).toString());`}))}}]});
fs.writeFileSync(root+'/package.json',JSON.stringify({name:'snowdestop-public',private:true,type:'module',engines:{node:'24.x'}}));
fs.writeFileSync(root+'/vercel.json',JSON.stringify({version:2,regions:['sin1'],rewrites:[{source:'/(.*)',destination:'/api/site'}],functions:{'api/site.mjs':{maxDuration:15}}}));
console.log(JSON.stringify({revision:config.revision,publicRoutes:paths.length,output:root}));
