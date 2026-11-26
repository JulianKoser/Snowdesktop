import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {parse as parseCSS} from 'css-tree';
import {createHash} from 'node:crypto';
import {LEON_PHOTO_BASE64} from '../worker/leon-photo.js';
fs.rmSync('dist',{recursive:true,force:true});
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});fs.mkdirSync('.sites-runtime',{recursive:true});
const assets={'/favicon.svg':'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#426caa"/><g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M32 12v40M15 22l34 20M15 42l34-20M25 16l7 6 7-6M25 48l7-6 7 6"/></g></svg>'};
for(const name of ['snowos.html','snowos.css','snowos.js','snowos-models.js','snowos-strings.js','snowos-locale.js','updates.html','updates.css','updates.js','community.html','community.js','community.css','community-i18n.js','community-v2-preview.html','community-v2-preview.css','community-v2-preview.js','museum.css','museum-models.js','museum.js','ipod.html','ipod.css','ipod.js','index.html','account.html','account.css','app.js','editor.html','design-picker.js','design-rules.js','model.js','signin.html','preview-bridge.js','forum.html','forum.js','forum.css','sakura.css','sync.js','failover.js','theme.css','appearance.js','dock.js','localization.js','translations-about.js','translations-ui.js','translations-core.js','language-choice.js','language-bootstrap.js'])assets['/'+name]=fs.readFileSync('web/'+name,'utf8');
const binaryAssets={};
for(const name of ['tokyo-sakura.webp','snow-fox.webp'])binaryAssets['/assets/'+name]=fs.readFileSync('web/assets/'+name).toString('base64');
// Reject malformed stylesheets before packaging (including accidental JavaScript content).
for(const [name,source] of Object.entries(assets)){
 if(name.endsWith('.css'))parseCSS(source,{filename:name,onParseError(error){throw error}});
}
const editor=await build({entryPoints:['web/editor.js'],bundle:true,write:false,format:'esm',platform:'browser',minify:true,external:['/model.js']});
assets['/editor.js']=editor.outputFiles[0].text;
const account=await build({entryPoints:['web/account.js'],bundle:true,write:false,format:'esm',platform:'browser',minify:true});assets['/account.js']=account.outputFiles[0].text;
const sources={};
const allowed=['web','worker','scripts','drizzle','docs','portable','.github'];
function collect(dir){if(!fs.existsSync(dir))return;for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const f=path.posix.join(dir,entry.name);if(f==='portable/public-mirror-data.json')continue;if(entry.isDirectory())collect(f);else if(/\.(js|mjs|json|yaml|yml|html|css|md|sql|sh|toml|example|jsonc)$/.test(f))sources[f]=fs.readFileSync(f,'utf8')}}
allowed.forEach(collect);
for(const f of ['package.json','pnpm-lock.yaml','pnpm-workspace.yaml','.gitignore','.env.example','.openai/hosting.json','README.md'])if(fs.existsSync(f))sources[f]=fs.readFileSync(f,'utf8');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
const info={release:'SnowDesktop Aqua 2026.11.20',builtAt:new Date().toISOString()};
const components=Object.entries(pkg.dependencies||{}).map(([name,range])=>({name,version:JSON.parse(fs.readFileSync('node_modules/'+name+'/package.json','utf8')).version}));
const auditFile='docs/dependency-audit.json',audit=fs.existsSync(auditFile)?JSON.parse(fs.readFileSync(auditFile,'utf8')):{checkedAt:null,status:'Noch nicht geprüft'};
const etags=Object.fromEntries(Object.entries(assets).map(([name,body])=>[name,'\"'+createHash('sha256').update(body).digest('hex')+'\"']));etags['/assets/leon-profile.jpeg']='\"'+createHash('sha256').update(LEON_PHOTO_BASE64).digest('hex')+'\"';
const banner='const BINARY_ASSETS='+JSON.stringify(binaryAssets)+';\n'+'const ASSET_ETAGS='+JSON.stringify(etags)+';\n'+'const ASSETS='+JSON.stringify(assets)+';\nconst SOURCE_FILES='+JSON.stringify(sources)+';\nconst BUILD_INFO='+JSON.stringify(info)+';\nconst COMPONENTS='+JSON.stringify(components)+';\nconst BUILD_AUDIT='+JSON.stringify(audit)+';\n';
await build({entryPoints:['worker/index.js'],bundle:true,format:'esm',platform:'browser',outfile:'dist/server/index.js',banner:{js:banner},minify:true,legalComments:'eof'});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
if(process.argv.includes('--portable')){
 fs.mkdirSync('dist/portable',{recursive:true});
 await build({entryPoints:['portable/worker-entry.js'],bundle:true,format:'esm',platform:'browser',outfile:'dist/portable/worker.js',banner:{js:banner},minify:true,legalComments:'eof'});
}
console.log('Built worker, protected CodeMirror editor and portable source backup.');
