import {parse as parseHTML,serialize} from 'parse5';
import {parse as parseJS} from 'acorn';
import {transform} from 'sucrase';
import {parse as parseCSS} from 'css-tree';
// MARK: Real persisted frontend sources, compiled inside an opaque-origin sandbox
export const codePolicy="sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; default-src 'none'; script-src 'unsafe-inline' https:; style-src 'unsafe-inline' https:; img-src https: data:; font-src https: data:; connect-src https:; media-src https: data:; frame-src 'self' https: data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const scriptSafe=s=>s.replace(/<\/script/gi,'<\\/script');
const jsJSON=x=>JSON.stringify(x).replace(/</g,'\\u003c');
function resolveFile(from,spec,files){
 if(!spec||/^[a-z]+:/i.test(spec)||spec.includes('?')||spec.includes('#'))throw Error('Nur lokale Modulimporte unterstützt: '+spec);
 const parts=(spec.startsWith('/')?'':from.split('/').slice(0,-1).join('/')+'/')+spec;
 const result=[];for(const p of parts.split('/')){if(!p||p==='.')continue;if(p==='..'){if(!result.length)throw Error('Pfad verlässt das Projekt.');result.pop()}else result.push(p)}
 const path=result.join('/');for(const n of [path,path+'.js',path+'.ts',path+'.json',path+'/index.js'])if(files.has(n))return n;
 throw Error('Datei fehlt: '+path);
}
function walk(node,fn){if(!node||typeof node!=='object')return;fn(node);for(const v of Object.values(node)){if(Array.isArray(v))v.forEach(x=>walk(x,fn));else if(v&&typeof v==='object')walk(v,fn)}}
export function compileProject(project,siteConfig,{diagnostics=false}={}){
 const files=new Map(project.files.map(f=>[f.path,f.content]));if(!files.has('index.html'))throw Error('index.html fehlt.');
 const modules={},imports={};let inline=0;
 function compileModule(path,source){
  if(Object.hasOwn(modules,path))return;
  modules[path]='';imports[path]={};
  if(path.endsWith('.json')){modules[path]='module.exports='+jsJSON(JSON.parse(source))+';';return}
  const code=transform(source,{transforms:path.endsWith('.ts')?['typescript','imports']:['imports'],filePath:path,production:true}).code;
  const ast=parseJS(code,{ecmaVersion:'latest',sourceType:'script',locations:true});
  walk(ast,node=>{if(node.type==='ImportExpression')throw Error(path+': dynamische Importe benötigen einen externen Build.');
   if(node.type==='CallExpression'&&node.callee?.name==='require'){
    const spec=node.arguments[0]?.value;if(node.arguments.length!==1||typeof spec!=='string')throw Error(path+': nur statische Importe sind erlaubt.');
    const dependency=resolveFile(path,spec,files);imports[path][spec]=dependency;compileModule(dependency,files.get(dependency));
   }});
  modules[path]=code+'\n//# sourceURL=snow-project/'+path;
 }
 // Check all files, including files not referenced by the entry point.
 for(const [path,content]of files){try{
  if(/\.(js|ts|json)$/.test(path))compileModule(path,content);
  if(path.endsWith('.css'))parseCSS(content,{positions:true,onParseError:e=>{throw e}});
 }catch(e){throw Error(path+': '+e.message)}}
 const doc=parseHTML(files.get('index.html'));
 const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
 const replacement=(tagName,text)=>{const d=parseHTML('<'+tagName+'></'+tagName+'>');let found;walkHTML(d,n=>{if(n.tagName===tagName)found=n});found.childNodes=[{nodeName:'#text',value:text,parentNode:found}];return found};
 let body,head;const scriptNodes=[];
 function walkHTML(n,fn){fn(n);for(const c of n.childNodes||[])walkHTML(c,fn)}
 walkHTML(doc,n=>{if(n.tagName==='body')body=n;if(n.tagName==='head')head=n;
  if(n.tagName==='base')throw Error('base-Elemente sind im geschützten Projekt nicht unterstützt.');
  if(n.tagName==='style'){parseCSS(n.childNodes.map(c=>c.value||'').join(''),{onParseError:e=>{throw e}})}
  if(n.tagName==='script'){
   const type=attr(n,'type');if(type&& !['module','text/javascript','application/javascript'].includes(type))return;
   const src=attr(n,'src');if(src&&src.startsWith('https://'))return;
   const path=src?resolveFile('index.html',src,files):'__inline_'+(++inline)+'.js';
   if(!src)compileModule(path,n.childNodes.map(c=>c.value||'').join(''));
   else if(!Object.hasOwn(modules,path))throw Error('Script muss .js oder .ts sein: '+path);
   n.attrs=[];n.childNodes=[{nodeName:'#text',value:'window.__snowRequire('+jsJSON(path)+');',parentNode:n}];scriptNodes.push(n);
  }
  if(n.tagName==='link'&&attr(n,'rel')==='stylesheet'){
   const href=attr(n,'href');if(href?.startsWith('https://'))return;
   const path=resolveFile('index.html',href,files);if(!path.endsWith('.css'))throw Error('Stylesheet muss .css sein.');
   const next=replacement('style',files.get(path).replace(/<\/style/gi,'<\\/style'));Object.assign(n,next);
  }
  // No pretend asset uploads: local raster references must point to the media library.
  if(['img','source'].includes(n.tagName)){const a=n.attrs?.find(a=>a.name==='src');if(a?.value.startsWith('media:')){const m=siteConfig?.media?.find(m=>'media:'+m.id===a.value);if(!m)throw Error('Mediendatei fehlt: '+a.value);a.value=m.data}else if(a?.value&&!/^(https:|data:)/.test(a.value))throw Error('Lokales Bild nicht gefunden: '+a.value+'. Nutze media:Kennung aus Medien oder HTTPS.');}
 });
 const loader='window.SNOW_CONFIG='+jsJSON(siteConfig)+';window.SNOW_DIAGNOSTICS='+diagnostics+';\n'+
 '(()=>{const factories={'+Object.entries(modules).map(([path,code])=>jsJSON(path)+':function(exports,require,module){\n'+scriptSafe(code)+'\n}').join(',')+'};const links='+jsJSON(imports)+',cache={};window.__snowRequire=function load(path){if(cache[path])return cache[path].exports;const module={exports:{}};cache[path]=module;if(!factories[path])throw Error("Datei fehlt: "+path);factories[path](module.exports,s=>load(links[path][s]),module);return module.exports;};})();\n'+(diagnostics?diagnosticsBridge:'');
 head.childNodes.unshift(replacement('script',loader));
 // Modules run after parsing, matching the original module-script behavior.
 for(const n of scriptNodes){const parent=findParent(doc,n);if(parent){parent.childNodes=parent.childNodes.filter(c=>c!==n);body.childNodes.push(n);n.parentNode=body}}
 return serialize(doc);
}
function findParent(node,target){for(const child of node.childNodes||[]){if(child===target)return node;const f=findParent(child,target);if(f)return f}return null}
export const diagnosticsBridge="(()=>{let count=0;const send=(kind,data)=>{if(count++<150)parent.postMessage({snowDiagnostic:true,kind,data},'*')};for(const level of ['log','warn','error']){const original=console[level];console[level]=(...args)=>{original.apply(console,args);send(level,args.map(x=>{try{return typeof x==='string'?x:JSON.stringify(x)}catch{return '[Objekt]'}}).join(' ').slice(0,2000))}}addEventListener('error',e=>send('error',e.message+' · '+(e.filename||'')+':'+e.lineno));addEventListener('unhandledrejection',e=>send('error',String(e.reason)));addEventListener('load',()=>setTimeout(()=>{const n=performance.getEntriesByType('navigation')[0];send('performance',n?{dom:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),resources:performance.getEntriesByType('resource').map(r=>({name:r.name.split('?')[0].slice(0,180),ms:Math.round(r.duration),bytes:r.transferSize})).slice(0,50)}:{})},100));})();";
