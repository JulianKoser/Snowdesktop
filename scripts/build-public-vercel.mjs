import fs from 'node:fs';
import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
import './build.mjs';
import {WORK_ORIGIN as origin} from '../portable/site-origins.js';
const configResponse=await fetch(origin+'/api/content');if(!configResponse.ok)throw Error('Published content unavailable');
const config=await configResponse.json();
if(config.config.code.enabled)throw Error('Custom-code site needs a separately verified public deployment');
const paths=['/functions/ipod','/ipod.css','/ipod.js','/','/app.js','/model.js','/dock.js','/appearance.js','/localize.js','/localization.js','/language-choice.js','/language-bootstrap.js','/translations-core.js','/translations-about.js','/translations-ui.js','/theme.css','/sakura.css','/assets/tokyo-sakura.webp','/assets/snow-fox.webp','/favicon.svg','/forum','/forum.js','/forum.css','/assets/leon-profile.jpeg',...config.config.tabs.filter(t=>t.enabled&&t.kind==='html'&&t.id!=='community').map(t=>'/functions/'+encodeURIComponent(t.id))];
const snapshots={'/api/content':{body:Buffer.from(JSON.stringify(config)).toString('base64'),headers:{'Content-Type':'application/json; charset=utf-8'}}};
for(const path of paths){
 const response=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Public snapshot unavailable: '+path);
 const headers={};for(const key of ['content-type','content-security-policy','x-frame-options','permissions-policy'])if(response.headers.has(key))headers[key]=response.headers.get(key);
 snapshots[path]={body:Buffer.from(await response.arrayBuffer()).toString('base64'),headers};
}
// Use the reviewed repository client so the outage banner is part of this Vercel preview.
snapshots['/app.js']={body:Buffer.from(fs.readFileSync('web/app.js','utf8')).toString('base64'),headers:{'Content-Type':'text/javascript; charset=utf-8'}};
const home=Buffer.from(snapshots['/'].body,'base64').toString('utf8');
if(!home.includes('</head>'))throw Error('Public homepage has no closing head tag');
const appleStyle=String.raw`.apple-status-banner{position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:11;width:min(760px,94vw);display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:9px 14px;background:linear-gradient(#fff5e3,#ffe0b0);border:1px solid #d59b48;border-radius:0 0 8px 8px;box-shadow:0 3px 16px #0004;color:#68420d;font:12px/1.45 "Lucida Grande",Arial,sans-serif}.apple-status-heading{white-space:nowrap;color:#754300}.apple-status-detail{flex:1;min-width:120px}.apple-status-link{white-space:nowrap;color:inherit;font-weight:600}.has-apple-status.has-apple-news .intro{top:108px}.has-apple-status:not(.has-apple-news) .intro{top:70px}.has-apple-status.has-apple-news .announcement{top:calc(100px + env(safe-area-inset-top))}.has-apple-status:not(.has-apple-news) .announcement{top:calc(67px + env(safe-area-inset-top))}@media(max-width:700px){.apple-status-banner{width:calc(100vw - 16px);gap:5px;padding:7px 10px;font-size:10px}.apple-status-heading{font-size:10px}.apple-status-link{font-size:9px}.has-apple-status.has-apple-news .intro{top:96px}.has-apple-status:not(.has-apple-news) .intro{top:58px}.has-apple-status.has-apple-news .announcement{top:calc(96px + env(safe-area-inset-top))}.has-apple-status:not(.has-apple-news) .announcement{top:calc(58px + env(safe-area-inset-top))}}`;
snapshots['/'].body=Buffer.from(home.replace('</head>','<style>'+appleStyle+'</style></head>')).toString('base64');
fs.writeFileSync('portable/public-mirror-data.json',JSON.stringify(snapshots));
const root='dist/vercel-public';fs.mkdirSync(root+'/api',{recursive:true});
await build({entryPoints:['portable/public-mirror.js'],bundle:true,platform:'node',format:'esm',target:'node24',outfile:root+'/api/site.mjs',minify:true,plugins:[{name:'compress-public-snapshot',setup(b){b.onLoad({filter:/public-mirror-data\.json$/},()=>({loader:'js',contents:`import {gunzipSync} from 'node:zlib'; export default JSON.parse(gunzipSync(Buffer.from('${gzipSync(Buffer.from(JSON.stringify(snapshots))).toString('base64')}','base64')).toString());`}))}}]});
fs.writeFileSync(root+'/package.json',JSON.stringify({name:'snowdestop-public',private:true,type:'module',engines:{node:'24.x'}}));
fs.writeFileSync(root+'/vercel.json',JSON.stringify({version:2,regions:['sin1'],rewrites:[{source:'/(.*)',destination:'/api/site'}],functions:{'api/site.mjs':{maxDuration:15}}}));
console.log(JSON.stringify({revision:config.revision,publicRoutes:paths.length,output:root}));
