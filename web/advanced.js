import {renderAccountAdmin,renderModeratorAdmin} from './community-admin.js';
import {codeWidget} from './code-widget.js';
let fieldCounter=0;
let editor=null,selected='index.html',previewTimer,ctx=null,previewFrame=null,live=false;let projectKind='code';
const entries=[];let perf=null;
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
function button(p,text,fn,cls){const b=node('button',text,cls);b.onclick=()=>Promise.resolve().then(fn).catch(e=>ctx.status(e.message,true));p.append(b);return b}
function note(p,text){p.append(node('p',text,'note'))}
function input(p,label,value,type='text'){const id='advanced-'+String(++fieldCounter),l=node('label',label),n=node(type==='textarea'?'textarea':'input');if(type!=='textarea')n.type=type;n.id=id;n.value=value;l.htmlFor=id;p.append(l,n);return n}
function choice(p,label,value,options){const n=node('select'),id='advanced-'+String(++fieldCounter),l=node('label',label);n.id=id;l.htmlFor=id;for(const [v,t]of options)n.append(new Option(t,v));n.value=value;p.append(l,n);return n}
function toggle(p,label,value){const l=node('label',undefined,'row'),n=node('input');n.type='checkbox';n.checked=value;l.append(n,document.createTextNode(label));p.append(l);return n}
function card(p,title){const c=node('div',undefined,'section-card');c.append(node('h3',title));p.append(c);return c}
function download(p,label,path){const a=node('a',label,'download-link');a.href=path;a.download='';p.append(a)}
function log(kind,data){entries.push({at:new Date(),kind,data});if(entries.length>150)entries.shift();if(kind==='performance')perf=data;const box=document.getElementById('liveConsole');if(box){box.replaceChildren(...entries.slice(-25).map(e=>node('pre',e.at.toLocaleTimeString()+' ['+e.kind+'] '+(typeof e.data==='string'?e.data:JSON.stringify(e.data,null,2)))))}}
addEventListener('message',event=>{
 const main=document.getElementById('previewFrame');
 if(event.source!==previewFrame?.contentWindow&&event.source!==main?.contentWindow)return;
 if(!event.data?.snowDiagnostic||!['log','warn','error','performance'].includes(event.data.kind))return;
 log(event.data.kind,event.data.data);
});
export function disposeAdvanced(){editor?.destroy();editor=null;clearTimeout(previewTimer);previewFrame=null;live=false}
export function isAdvanced(section){return ['account-settings','moderators','ipod','code','diagnostics','operations','backups','updates','banner'].includes(section)}
export async function renderAdvanced(section,c){
 ctx=c;disposeAdvanced();const p=c.panel;p.replaceChildren();
 p.append(node('h2',({ipod:'iPod programmieren',code:'Projektdateien & Code',diagnostics:'Diagnose & Sicherheit',operations:'Wartung & Aufgaben',backups:'Backups & Umzug',updates:'Updates & Änderungsprotokoll',banner:'Eigene Mitteilungen'})[section]));
 if(section==='account-settings')return renderAccountAdmin(c);
 if(section==='moderators')return renderModeratorAdmin(c);
 if(section==='ipod')return renderIPodBehavior(p);
 if(section==='code'){projectKind=section;return renderCode(p)}
 if(section==='diagnostics')return renderDiagnostics(p);
 if(section==='operations')return renderOperations(p);
 if(section==='backups')return renderBackups(p);
 if(section==='updates')return renderUpdates(p);
 if(section==='banner')return renderBanner(p);
}
async function renderCode(p){
 const config=ctx.getConfig(),project=config[projectKind];
 if(projectKind==='ipod')note(p,'Programmiere das Click Wheel, Menüs, Musikwiedergabe, Design und weitere Funktionen mit HTML, CSS und JavaScript. Änderungen werden als Entwurf gespeichert und nach Veröffentlichung auf beiden Seiten verwendet. Der iPod-Code läuft isoliert und erhält keinen Zugriff auf Konten oder Entwicklerrechte.');
 else note(p,'Diese echten Projektdateien werden in der Datenbank versioniert. Mit „Code-Webseite verwenden“ ersetzt index.html die öffentliche Oberfläche nach dem Veröffentlichen. HTML, CSS, JavaScript und TypeScript sind editierbar. Servercode, Anmeldung und Rechte bleiben geschützt und sind im vollständigen Export verfügbar.');
 if(!project.files.length){
  button(p,projectKind==='ipod'?'iPod-Originalcode laden':'Aktuelle SnowDesktop-Oberfläche als Projekt übernehmen',async()=>{const r=await ctx.api(projectKind==='ipod'?'/api/editor/ipod-seed':'/api/editor/source-seed');ctx.history();project.files=r.files;ctx.render()},'primary');
  note(p,'Die Übernahme legt einen privaten Quellcode-Entwurf an. Das derzeitige Design und die Veröffentlichung bleiben bestehen.');
  return;
 }
 const enabled=toggle(p,projectKind==='ipod'?'Eigenen iPod-Code verwenden (nach Veröffentlichung)':'Code-Webseite verwenden (wirksam erst nach Veröffentlichung)',project.enabled);enabled.onchange=()=>{ctx.history();project.enabled=enabled.checked};
 const file=choice(p,'Projektdatei',project.files.some(f=>f.path===selected)?selected:project.files[0].path,project.files.map(f=>[f.path,f.path]));
 selected=file.value;file.onchange=()=>{selected=file.value;ctx.render()};
 const actions=node('div',undefined,'tabTools');p.append(actions);
 const filename=input(p,'Dateipfad für neue Datei oder Umbenennung','', 'text');filename.placeholder='components/beispiel.ts';
 button(actions,'Datei anlegen',()=>{if(!validPath(filename.value)||project.files.some(f=>f.path===filename.value))throw Error('Bitte einen neuen Pfad mit .html, .css, .js, .ts oder .json eingeben.');if(project.files.length>=40)throw Error('Bis zu 40 Dateien möglich.');ctx.history();selected=filename.value;project.files.push({path:selected,content:selected.endsWith('.json')?'{}':''});ctx.render()});
 button(actions,'Umbenennen',()=>{if(selected==='index.html')throw Error('index.html bleibt der Einstiegspunkt.');if(!validPath(filename.value)||project.files.some(f=>f.path===filename.value))throw Error('Ungültiger oder vorhandener Pfad.');ctx.history();project.files.find(f=>f.path===selected).path=filename.value;selected=filename.value;ctx.render()});
 button(actions,'Datei entfernen',()=>{if(selected==='index.html')throw Error('index.html kann nicht entfernt werden.');if(!confirm('Datei '+selected+' aus dem Entwurf entfernen?'))return;ctx.history();project.files=project.files.filter(f=>f.path!==selected);selected='index.html';ctx.render()},'danger');
 const fileData=project.files.find(f=>f.path===selected),tools=node('div',undefined,'tabTools'),area=node('div'),info=node('p',fileData.content.length+' Zeichen · Änderungen werden automatisch gespeichert.','help');
 p.append(tools,area,info);
 let checkpoint=false;
 editor=codeWidget(area,selected,fileData.content,value=>{if(!checkpoint){ctx.history();checkpoint=true}else ctx.changed();fileData.content=value;info.textContent=value.length+' Zeichen · Entwurf wird gespeichert.';if(live){clearTimeout(previewTimer);previewTimer=setTimeout(refreshCodePreview,1600)}});
 button(tools,'Formatieren',()=>editor.format());button(tools,'Suchen / Ersetzen',()=>editor.search());
 button(tools,'Projekt prüfen',async()=>{const r=await ctx.api(projectKind==='ipod'?'/api/editor/ipod-check':'/api/editor/code-check',{config:ctx.getConfig()});ctx.status(r.checks.join(' · ')+' ✓');log('log',r.limits.join(' '))});
 note(p,'Lokale ES-Modulimporte und JSON werden gebündelt; TypeScript wird ohne Typprüfung übersetzt. npm-Module, dynamische Importe und Serverfunktionen benötigen einen externen Build. Bilder aus „Medien“ über media:Kennung einbinden. Änderungen an Dateinamen erfordern passende Importpfade.');
 const liveToggle=toggle(p,'Live-Vorschau nach Änderungen aktualisieren',false);liveToggle.onchange=()=>{live=liveToggle.checked;if(live)refreshCodePreview().catch(e=>ctx.status(e.message,true))};
 const controls=node('div',undefined,'tabTools');p.append(controls);button(controls,'Code-Vorschau laden',refreshCodePreview,'primary');
 const size=choice(p,'Vorschau-Breite','100%',[['100%','Desktop'],['768px','Tablet · 768 px'],['390px','Smartphone · 390 px']]);
 previewFrame=node('iframe');previewFrame.title='Isolierte Code-Vorschau';previewFrame.className='code-preview';previewFrame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');p.append(previewFrame);size.onchange=()=>previewFrame.style.width=size.value;
 p.append(node('h3','Laufzeitkonsole'));const consoleBox=node('div');consoleBox.id='liveConsole';consoleBox.className='console';p.append(consoleBox);log('log','Konsole bereit. Ausgaben erscheinen erst nach einer Vorschau.');
}
function validPath(p){return /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(html|css|js|ts|json)$/.test(p)&&p.length<=120}
async function refreshCodePreview(){
 try{const r=await ctx.api(projectKind==='ipod'?'/api/editor/ipod-check':'/api/editor/code-check',{config:ctx.getConfig()});const saved=await ctx.save();if(!saved||!previewFrame)return;previewFrame.src=(projectKind==='ipod'?'/functions/ipod':'/code-site')+'?preview=1&force=1&revision='+saved.revision;ctx.status('Code geprüft · Vorschau von Entwurf #'+saved.revision)}
 catch(e){ctx.status(e.message,true);log('error',e.message)}
}
async function renderDiagnostics(p){
 note(p,'Messwerte entstehen durch echte Anfragen und deine Vorschau. Die Backend-Prüfung ist kein vollständiger Sicherheitstest. Die Fehlerkonsole zeigt Vorschaufehler dieser Sitzung; Serverfehler stehen im Änderungsprotokoll.');
 const results=card(p,'Netzwerk & API');button(results,'Anfragen jetzt messen',async()=>{
  const out=node('div');results.append(out);
  for(const path of ['/api/health','/api/content','/api/session']){const start=performance.now();try{const r=await fetch(path,{cache:'no-store'});const bytes=(await r.arrayBuffer()).byteLength;out.append(node('p',path+' · HTTP '+r.status+' · '+Math.round(performance.now()-start)+' ms · '+bytes.toLocaleString('de-DE')+' Bytes'))}catch(e){out.append(node('p',path+' · '+e.message,'error-box'))}}
 });
 const monitor=card(p,'Performance der letzten Vorschau');monitor.append(node('p',perf?'DOM bereit: '+perf.dom+' ms · Ladeereignis: '+perf.load+' ms':'Noch keine Messung. Öffne zuerst eine Webseiten- oder Code-Vorschau.'));
 if(perf?.resources)for(const r of perf.resources)monitor.append(node('p',r.name+' · '+r.ms+' ms · '+r.bytes+' übertragene Bytes','help'));
 const security=card(p,'Sicherheitsübersicht');security.append(node('ul'));for(const text of ['Serverseitige Eigentümer- und Teamprüfung','Private Entwürfe, geschützte Backups und Operations-APIs','Ursprungsprüfung bei Schreibzugriffen und Konfliktschutz','Eigener Code ohne Zugriff auf die Administrator-Sitzung','Keine Browser-Zugangsdaten im Quellcode-Export'])security.lastChild.append(node('li',text));
 if(ctx.permissions.owner)button(security,'Zugriffsschutz und Backend jetzt prüfen',async()=>{const r=await ctx.api('/api/editor/operations/run',{});security.append(report(r));ctx.status(r.ok?'Backend-Prüfungen bestanden.':'Prüfungen fehlgeschlagen. Details unten.',!r.ok)});
 p.append(node('h3','Fehlerkonsole'));const box=node('div');box.id='liveConsole';box.className='console';p.append(box);
 if(entries.length)for(const e of entries.slice(-30))box.append(node('pre',e.at.toLocaleTimeString()+' ['+e.kind+'] '+JSON.stringify(e.data)));else box.append(node('p','Noch keine Vorschauausgaben.'));
 button(p,'Sitzungskonsole leeren',()=>{entries.length=0;box.replaceChildren()});
}
function report(r){const d=node('div');d.append(node('h3',(r.ok?'Prüfung bestanden':'Prüfung benötigt Aufmerksamkeit')+' · '+new Date(r.at).toLocaleString('de-DE')));for(const c of r.checks||[])d.append(node('p',(c.ok?'✓ ':'✕ ')+c.name+' · '+c.ms+' ms · '+c.detail));for(const a of r.actions||[])d.append(node('p',a));if(!r.actions?.length)d.append(node('p','Keine Inhaltsänderung erforderlich.'));return d}
async function renderOperations(p){
 if(!ctx.permissions.owner){note(p,'Betrieb und automatische Aufgaben verwaltet der Eigentümer.');return}
 const s=await ctx.api('/api/editor/operations');
 const state=card(p,'Tatsächlicher Betriebsstatus');state.append(node('p',s.scheduler));state.append(node('p',s.lastScheduledRun?'Letzter Hintergrundlauf: '+new Date(s.lastScheduledRun).toLocaleString('de-DE'):'Noch kein ausgeführter Hintergrundlauf bestätigt.'));state.append(node('p',s.maintenance.enabled?'Wartungsmodus aktiv: '+s.maintenance.scope+' · '+s.maintenance.reason:'Öffentliche Webseite freigegeben.'));
 note(p,'Die folgenden Regeln gelten für den angeschlossenen Prüfdienst. Das Speichern startet auf ChatGPT Sites keinen eigenen Zeitgeber. Eine ChatGPT-Aufgabe oder der externe Cloudflare-Cron muss eingerichtet sein. Die bisherige ChatGPT-Aufgabe war beim Ausbau nicht mehr erreichbar. Einstellungen steuern echte Prüfungen, keine simulierte Selbstreparatur.');
 const task=card(p,s.task.deleted?'Aufgabe gelöscht / deaktiviert':'Wartungsaufgabe bearbeiten');
 const enabled=toggle(task,'Ausführung durch angeschlossenen Dienst erlauben',s.task.enabled),interval=choice(task,'Prüfintervall in Stunden',String(s.task.intervalHours),[4,8,12,24].map(n=>[String(n),String(n)]));
 const rollback=toggle(task,'Ungültige veröffentlichte Inhalte auf einen geprüften Stand zurücksetzen',s.task.autoRollback),protect=toggle(task,'Bei fehlgeschlagenem Zugriffsschutz oder ungültiger Veröffentlichung automatisch absichern',s.task.automaticProtection);
 button(task,'Aufgabe speichern',async()=>{await ctx.api('/api/editor/operations/task',{revision:s.revision,enabled:enabled.checked,intervalHours:Number(interval.value),autoRollback:rollback.checked,automaticProtection:protect.checked});ctx.status('Wartungsregeln dauerhaft gespeichert.');ctx.render()},'primary');
 button(task,'Aufgabe löschen',async()=>{if(!confirm('Wiederkehrende Inhaltsprüfungen deaktivieren und die Aufgabe entfernen?'))return;await ctx.api('/api/editor/operations/task',{revision:s.revision,action:'delete'});ctx.render()},'danger');
 button(p,'Prüfung jetzt ausführen',async()=>{const r=await ctx.api('/api/editor/operations/run',{});p.append(report(r))},'primary');
 note(p,'Automatische Wiederherstellung betrifft gespeicherte Website-Inhalte und Projektdateien. Fehler im Servercode benötigen einen geprüften Build. Der Prüfdienst beendet nur einen selbst gesetzten Wartungsmodus nach erfolgreichen Tests; manuelle Sperren bleiben bestehen.');
 const maintenance=card(p,'Wartungsmodus');const mode=toggle(maintenance,'Wartungsmodus aktiv',s.maintenance.enabled),scope=choice(maintenance,'Betroffener Bereich',s.maintenance.scope,[['all','Gesamte öffentliche Webseite'],['functions','Eigene HTML-Funktionen / Code-Webseite']]),reason=input(maintenance,'Interner Grund',s.maintenance.reason);
 button(maintenance,'Wartungsmodus übernehmen',async()=>{await ctx.api('/api/editor/operations/maintenance',{revision:s.revision,enabled:mode.checked,scope:scope.value,reason:reason.value});ctx.status('Wartungsmodus aktualisiert.');ctx.render()});
 note(maintenance,'Der geschützte Editor und Entwurfsvorschauen bleiben erreichbar. Öffentliche betroffene Routen liefern HTTP 503. Zum Aufheben müssen die Backend-Prüfungen bestehen.');
}
async function renderBackups(p){
 note(p,'Jeder gespeicherte Stand bleibt im Versionsverlauf. Vor jeder Veröffentlichung wird der bisher öffentliche Stand zusätzlich gesichert. Die letzten 50 benannten Sicherungen werden aufbewahrt.');
 if(!ctx.permissions.owner){note(p,'Komplett-Export und Betriebssicherungen sind dem Eigentümer vorbehalten. Inhalte kannst du weiterhin unter Import & Export sichern.');return}
 const replication=card(p,'Work ↔ Neon · Datenabgleich');
 const sync=await ctx.api('/api/editor/replication');
 note(replication,sync.message);note(replication,String(sync.pendingChanges)+' vorgemerkte Änderungen · '+String(sync.conflicts)+' Konflikte. Work verwendet weiterhin seine eigene Datenbank.');
 const downloads=card(p,'Vollständiger Download');
 download(downloads,'↓ Quellcode + aktueller Datenstand als ZIP','/api/editor/export.zip');
 download(downloads,'↓ Öffentliche Website als statisches ZIP (z. B. Vercel)','/api/editor/static.zip');
 download(downloads,'↓ Gesamten Versionsverlauf als NDJSON','/api/editor/history.ndjson');
 note(downloads,'Die statische Kopie enthält die veröffentlichte Webseite ohne Server und ohne Online-Editor. Sie kann unabhängig von ChatGPT auf einem statischen Hoster laufen. Für den vollständigen Editorbetrieb das Quellcode-Backup und die Hosting-Anleitung verwenden.');
 note(downloads,'Das ZIP enthält Quellcode, Medien, Konten, öffentliche Passkey-Schlüssel, Community und Versionsverlauf. Große Historien werden stückweise übertragen. Während des Downloads möglichst keine Änderungen vornehmen. Für einen Serverumzug sind eine Schreibpause und eine Prüfung des Exports erforderlich. Private Passkey-Schlüssel bleiben auf deinen Geräten; aktive Sitzungen und Server-Zugangsdaten werden nicht exportiert.');
 button(p,'Sicherung jetzt erstellen',async()=>{await ctx.save();await ctx.api('/api/editor/backups',{});ctx.render()},'primary');
 const r=await ctx.api('/api/editor/backups');for(const b of r.backups){const row=card(p,'#'+b.id+' · '+b.reason);row.append(node('p',new Date(b.created_at).toLocaleString('de-DE')+' · Inhalt #'+b.revision));button(row,'Als Entwurf wiederherstellen',async()=>{if(!confirm('Diesen Stand als neuen privaten Entwurf laden?'))return;const saved=await ctx.save();if(!saved)return;await ctx.api('/api/editor/backups/restore',{id:b.id,revision:saved.revision});location.reload()})}
 const portability=card(p,'Unabhängiger Betrieb');
 note(portability,'Für den externen Betrieb vorbereitet: Cloudflare Workers + D1, Cloudflare Access für eine Anmeldung ohne ChatGPT, ein eigener Cron-Trigger und eine workers.dev-Adresse. Der externe Hosting-Account, die Datenbank und Access-Anwendung sind noch nicht eingerichtet. Die aktuelle Sites-Anmeldung bleibt deshalb an ChatGPT gebunden.');
 note(portability,'Ein kostenloser Tarif ist an Anbieterlimits gebunden und keine Garantie für kostenlosen Dauerbetrieb. Eine eigene gekaufte Domain ist optional. Vercel benötigt für den vollständigen Betrieb zusätzlich eine Datenbank und Authentifizierung; Vercel Hobby erlaubt keinen Vierstunden-Cron.');
}
async function renderUpdates(p){
 if(!ctx.permissions.owner){note(p,'Systemupdates und Betriebsprotokoll sind dem Eigentümer vorbehalten.');return}
 const r=await ctx.api('/api/editor/updates'),build=card(p,'Installierter Stand');
 build.append(node('p',r.build.release+' · gebaut am '+new Date(r.build.builtAt).toLocaleString('de-DE')));
 note(build,r.policy);build.append(node('p','Abhängigkeitsprüfung: '+(r.audit.checkedAt?new Date(r.audit.checkedAt).toLocaleString('de-DE')+' · '+r.audit.status:r.audit.status)));
 const deps=node('details');deps.append(node('summary','Installierte Komponenten'));for(const c of r.components)deps.append(node('p',c.name+' '+c.version,'help'));build.append(deps);
 note(p,'Der integrierte Editor veröffentlicht unterstützte Frontend-Dateien direkt. Sicherheitsupdates der Laufzeitbibliotheken werden über den Quellcode-Build eingespielt. Ohne angeschlossenen Entwicklungsdienst gibt es hier keine automatische Installation oder KI-Reparatur.');
 const events=await ctx.api('/api/editor/audit');const logCard=card(p,'Änderungs- und Wartungsprotokoll');if(!events.events.length)logCard.append(node('p','Noch keine Einträge.'));
 for(const e of events.events){const d=node('details');d.append(node('summary',new Date(e.created_at).toLocaleString('de-DE')+' · '+e.action),node('pre',JSON.stringify(e.detail,null,2)));logCard.append(d)}
 button(p,'Protokoll als JSON herunterladen',()=>{const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(events,null,2)],{type:'application/json'}));a.download='snowdesktop-wartungsprotokoll.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
}
function renderBanner(p){
 const b=ctx.getConfig().banner;
 note(p,'News-Banner mit eigenem Text, Link zum Newsroom und optionalem Veröffentlichungszeitraum.');
 const enabled=toggle(p,'Mitteilungsbanner anzeigen',b.enabled);enabled.onchange=()=>{ctx.history();b.enabled=enabled.checked};
 for(const [key,label]of [['text','Eigener Mitteilungstext'],['url','Optionaler Link (HTTPS oder #seitenkennung)'],['start','Beginn (ISO-Datum, leer = sofort)'],['end','Ende (ISO-Datum, leer = unbegrenzt)']]){const n=input(p,label,b[key],key==='text'?'textarea':'text');let first=true;n.oninput=()=>{if(first){ctx.history();first=false}else ctx.changed();b[key]=n.value}};
 const tone=choice(p,'Darstellung',b.tone,[['info','Information'],['success','Erfolg'],['warning','Wichtiger Hinweis']]);tone.onchange=()=>{ctx.history();b.tone=tone.value};
 const dismiss=toggle(p,'Besucher dürfen das Banner für diese Sitzung schließen',b.dismissible);dismiss.onchange=()=>{ctx.history();b.dismissible=dismiss.checked};
}

// MARK: Behavior-only iPod editor; the device template is never editable here.
function renderIPodBehavior(p){
 const config=ctx.getConfig();config.ipodBehavior||={enabled:false,code:''};const behavior=config.ipodBehavior;
 note(p,'Hier programmierst du ausschließlich iPod-Funktionen in JavaScript. Gehäuse, Layout und Gestaltung bleiben fest. Der Code läuft ohne Zugriff auf das Seitendokument oder Konten. Speichern, Vorschau und Veröffentlichen funktionieren auf Work und Vercel.');
 const enabled=toggle(p,'Eigene Funktionen aktivieren',behavior.enabled);enabled.onchange=()=>{ctx.history();behavior.enabled=enabled.checked;ctx.changed()};
 const area=node('div');p.append(area);let checkpoint=false;
 editor=codeWidget(area,'functions.js',behavior.code,value=>{if(!checkpoint){ctx.history();checkpoint=true}behavior.code=value;ctx.changed()});
 const controls=node('div',undefined,'tabTools');p.append(controls);
 button(controls,'Beispiel einsetzen',()=>{ctx.history();behavior.code='// MARK: Custom playback functions\napi.addMenu("Leise Wiedergabe", () => {\n  api.setVolume(0.25);\n  api.play(0);\n});\n\napi.on("track", state => {\n  api.message("Jetzt läuft: " + state.title);\n});';behavior.enabled=true;ctx.changed();ctx.render()});
 button(controls,'Funktionsvorschau',async()=>{await ctx.api('/api/editor/ipod-check',{config:ctx.getConfig()});const saved=await ctx.save();if(saved)previewFrame.src='/functions/ipod?preview=1&revision='+saved.revision},'primary');
 button(controls,'Formatieren',()=>editor.format());
 note(p,'API: api.addMenu(Titel, Funktion), api.on("ready" | "track" | "play" | "pause" | "next" | "previous" | "select" | "back", Funktion), api.play(Titelindex), api.pause(), api.next(), api.previous(), api.setVolume(0…1), api.setShuffle(true/false), api.message(Text). Ereignisse liefern {title, track, playing, volume, shuffle, count}. JavaScript-Berechnungen und Timer sind möglich; HTML, CSS, Netzwerkzugriff und DOM-Manipulation sind nicht Teil dieser Schnittstelle.');
 previewFrame=node('iframe');previewFrame.title='iPod-Funktionsvorschau';previewFrame.className='code-preview';previewFrame.setAttribute('sandbox','allow-scripts allow-same-origin');p.append(previewFrame);
}
