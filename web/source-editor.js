import {codeWidget} from './code-widget.js';
let widget;let sourceDirty=false;
window.addEventListener('beforeunload',e=>{if(sourceDirty){e.preventDefault();e.returnValue=''}});
export function canLeaveSource(){return !sourceDirty||confirm("Ungespeicherte Quellcode-Änderungen verwerfen? Bitte vorher Quellcode speichern.")}
export function disposeSource(){widget?.destroy();widget=null}
export async function renderSource(ctx){
 const p=ctx.panel,n=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 p.replaceChildren(n('h2','Gesamter Website-Quellcode'),n('p','Design, Oberfläche, Editor, Serverfunktionen, Datenbankschema und Build-Dateien. Speichere Änderungen als Quellcode-Entwurf und lade das vollständige Projekt herunter.'));
 const notice=n('p','Quellcode-Entwürfe ändern die laufende Website noch nicht. Servercode muss gebaut, geprüft und über ChatGPT Sites bereitgestellt werden. „Veröffentlichen“ oben betrifft nur Seiteninhalte und das Frontend-Codeprojekt.');notice.className='note';p.append(notice);
 const r=await ctx.api('/api/editor/source'),files=r.files;let revision=r.revision,selected='web/index.html',dirty=false;sourceDirty=false;
 const label=n('label','Quelldatei'),picker=n('select');picker.id='source-file';label.htmlFor=picker.id;
 const refill=()=>{picker.replaceChildren(...Object.keys(files).sort().map(path=>new Option(path,path)));picker.value=selected};refill();p.append(label,picker);
 const tools=n('div');tools.className='tabTools';p.append(tools);const area=n('div'),info=n('p');p.append(area,info);
 const btn=(text,fn)=>{const b=n('button',text);b.onclick=()=>Promise.resolve().then(fn).catch(e=>ctx.status(e.message,true));tools.append(b);return b};
 const show=()=>{disposeSource();widget=codeWidget(area,selected,files[selected],value=>{files[selected]=value;dirty=true;sourceDirty=true;info.textContent='Ungespeicherte Quellcode-Änderungen';});info.textContent='Quellcode-Entwurf #'+revision+' · '+selected;};
 picker.onchange=()=>{selected=picker.value;show()};
 btn('Quellcode speichern',async()=>{const saved=await ctx.api('/api/editor/source',{revision,files});revision=saved.revision;dirty=false;sourceDirty=false;info.textContent='Quellcode-Entwurf #'+revision+' dauerhaft gespeichert · Build ausstehend';ctx.status('Quellcode gespeichert. Noch nicht bereitgestellt.');});
 btn('Formatieren',()=>widget.format());btn('Suchen / Ersetzen',()=>widget.search());
 btn('Datei anlegen',()=>{const path=prompt('Relativer Dateipfad, z. B. web/extra.css');if(!path)return;if(files[path]!==undefined||path.includes('..')||!/^\.?[a-zA-Z0-9_./-]+$/.test(path))throw Error('Ungültiger oder vorhandener Pfad');files[path]='';selected=path;dirty=true;sourceDirty=true;refill();show()});
 btn('Datei auf Live-Stand zurücksetzen',()=>{if(!confirm('Aktuelle Datei auf den bereitgestellten Stand zurücksetzen?'))return;if(r.liveFiles[selected]===undefined)delete files[selected];else files[selected]=r.liveFiles[selected];selected=Object.keys(files).includes(selected)?selected:'web/index.html';dirty=true;sourceDirty=true;refill();show()});
 btn('Aktuelle Datei herunterladen',()=>{const a=n('a');a.href=URL.createObjectURL(new Blob([files[selected]],{type:'text/plain'}));a.download=selected.split('/').pop();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
 const download=n('a','Gespeicherten vollständigen Quellcode als ZIP herunterladen');download.href='/api/editor/source.zip';download.className='download-link';p.append(download);
 
 show();
}
