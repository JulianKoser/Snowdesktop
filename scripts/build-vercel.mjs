import fs from 'node:fs';
import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
import './build.mjs';
import {postgresSchema} from './prepare-postgres-schema.mjs';
import {execFileSync} from 'node:child_process';
const root='dist/vercel';fs.mkdirSync(root+'/api',{recursive:true});
await build({entryPoints:['portable/vercel-handler.js'],bundle:true,platform:'node',format:'esm',target:'node24',outfile:root+'/api/site.mjs',minify:true});
// Keep each transfer small. The data modules are traced by Vercel and decoded once per isolate.
const compiled=fs.readFileSync(root+'/api/site.mjs');
const packed=gzipSync(compiled,{level:9}).toString('base64');
const chunks=packed.match(/.{1,24576}/g);
fs.mkdirSync(root+'/bundle',{recursive:true});
fs.mkdirSync(root+'/public',{recursive:true});fs.writeFileSync(root+'/public/.gitkeep','');
const imports=chunks.map((chunk,index)=>{
 const filename='part-'+String(index).padStart(3,'0')+'.mjs';
 fs.writeFileSync(root+'/bundle/'+filename,'export default '+JSON.stringify(chunk)+';\n');
 return 'import part'+index+" from '../bundle/"+filename+"';";
});
const names=chunks.map((_,index)=>'part'+index).join(',');
fs.writeFileSync(root+'/api/site.mjs',[...imports,"import {gunzipSync} from 'node:zlib';",'const runtime=gunzipSync(Buffer.from(['+names+"].join(''),'base64'));","const handler=import('data:text/javascript;base64,'+runtime.toString('base64')).then(module=>module.default);",'export default async function serve(req,res){return (await handler)(req,res);}', ''].join('\n'));
fs.writeFileSync(root+'/package.json',JSON.stringify({name:'snowdesktop',private:true,type:'module',engines:{node:'24.x'}}));
fs.writeFileSync(root+'/vercel.json',JSON.stringify({version:2,regions:['sin1'],rewrites:[{source:'/(.*)',destination:'/api/site'}],functions:{'api/site.mjs':{maxDuration:60}}},null,2));
fs.mkdirSync('dist/portable',{recursive:true});
fs.writeFileSync('dist/portable/postgres-schema.sql',postgresSchema().join(';\n')+';\n');
// Gate production/preview builds on the full security and regression suite.
execFileSync('pnpm',['test'],{stdio:'inherit'});
console.log('Prepared Vercel application, PostgreSQL schema and verified regression suite.');
