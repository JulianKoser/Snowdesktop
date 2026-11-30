import fs from 'node:fs';
import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
import './build.mjs';
import {postgresSchema} from './prepare-postgres-schema.mjs';

const output='.vercel/output';
const functionDir=output+'/functions/api/site.func';
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(functionDir,{recursive:true});
fs.mkdirSync(output+'/static',{recursive:true});

await build({
  entryPoints:['portable/vercel-handler.js'],
  bundle:true,
  platform:'node',
  format:'esm',
  target:'node24',
  outfile:functionDir+'/server.mjs',
  minify:true
});

// Keep the function bundle in small modules so Vercel can package it reliably.
const compiled=fs.readFileSync(functionDir+'/server.mjs');
const packed=gzipSync(compiled,{level:9}).toString('base64');
const chunks=packed.match(/.{1,24576}/g)||[];
if(!chunks.length)throw new Error('Vercel function bundle is empty');

const imports=chunks.map((chunk,index)=>{
  const filename='part-'+String(index).padStart(3,'0')+'.mjs';
  fs.writeFileSync(functionDir+'/'+filename,'export default '+JSON.stringify(chunk)+';\\n');
  return 'import part'+index+' from "./'+filename+'";';
});
const names=chunks.map((_,index)=>'part'+index).join(',');
fs.writeFileSync(functionDir+'/index.mjs',[
  ...imports,
  'import {gunzipSync} from "node:zlib";',
  'const runtime=gunzipSync(Buffer.from(['+names+'].join(""),"base64"));',
  'const handler=import("data:text/javascript;base64,"+runtime.toString("base64")).then(module=>module.default);',
  'export default async function serve(req,res){return (await handler)(req,res);}',
  ''
].join('\\n'));
fs.rmSync(functionDir+'/server.mjs',{force:true});

fs.writeFileSync(functionDir+'/.vc-config.json',JSON.stringify({
  runtime:'nodejs24.x',
  handler:'index.mjs',
  launcherType:'Nodejs',
  regions:['sin1'],
  maxDuration:60,
  supportsResponseStreaming:true
},null,2)+'\\n');

fs.writeFileSync(output+'/config.json',JSON.stringify({
  version:3,
  routes:[{src:'/(.*)',dest:'/api/site'}]
},null,2)+'\\n');

fs.mkdirSync('dist/portable',{recursive:true});
fs.writeFileSync('dist/portable/postgres-schema.sql',postgresSchema().join(';\\n')+';\\n');
console.log('Prepared Vercel Build Output API function and PostgreSQL schema.');
