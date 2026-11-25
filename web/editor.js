import {validSelector} from './design-rules.js';
import {renderDesign} from './design-studio.js';
import {renderSource,disposeSource,canLeaveSource} from './source-editor.js';
import {isAdvanced,renderAdvanced,disposeAdvanced} from './advanced.js';
import {DEFAULT_ACCOUNT_HTML,normalizeConfig,PALETTE,APPEARANCE,LANGUAGES,safeImage} from '/model.js';
// MARK: Owner editor, draft workflow, undo history, and version restoration
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let permissions={owner:false,canPublish:false},config,revision=0,publishedRevision=0,section=location.hash==='#design'?'design':'general',dirty=false,busy=false,undo=[],redo=[],changeId=0,saveTimer=null,conflict=false;
let writeQueue=Promise.resolve(), onDesignPick=null;
const copy=x=>JSON.parse(JSON.stringify(x));
function uuid(){if(crypto.randomUUID)return crypto.randomUUID();return [...crypto.getRandomValues(new Uint32Array(4))].map(n=>n.toString(16).padStart(8,'0')).join('')}
async function api(path,body){const r=await fetch(path,body?{signal:AbortSignal.timeout(30000),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{signal:AbortSignal.timeout(30000)});const result=await r.json();if(!r.ok)throw Object.assign(Error(result.error||'Anfrage fehlgeschlagen.'),{conflict:result.conflict,status:r.status});return result}
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
// MARK: Debounced durable drafts; writes are serialized and conflicts never overwrite another session
function changed(){dirty=true;changeId++;buttons();status('Änderungen werden automatisch als Entwurf gespeichert …');clearTimeout(saveTimer);if(!conflict)saveTimer=setTimeout(()=>save(false,true),1200)}
function history(){undo.push(copy(config));if(undo.length>60)undo.shift();redo=[];changed()}
function buttons(){
 $('undo').disabled=busy||!undo.length;$('redo').disabled=busy||!redo.length;
 for(const id of ['save','preview','publish'])$(id).disabled=busy||conflict;
 $('publish').disabled=busy||conflict||!permissions.canPublish;
 $('save').textContent=busy?'Wird gespeichert …':'Entwurf speichern';
 $('draftInfo').textContent='Entwurf #'+revision+' · Öffentlich #'+publishedRevision;
}
function field(parent,label,value,onchange,type='text',help){
 const id='f-'+uuid(),l=el('label',label);l.htmlFor=id;
 const n=el(type==='textarea'?'textarea':'input');if(type!=='textarea')n.type=type;n.id=id;n.value=value;
 let checkpoint=false;n.onfocus=()=>checkpoint=false;n.onblur=()=>checkpoint=false;
 n.oninput=()=>{if(!checkpoint){history();checkpoint=true}else changed();onchange(type==='number'?Number(n.value):n.value)};
 parent.append(l,n);if(help)parent.append(el('p',help,'help'));return n;
}
function check(parent,label,value,onchange){const l=el('label',undefined,'row'),n=el('input');n.type='checkbox';n.checked=value;n.onchange=()=>{history();onchange(n.checked)};l.append(n,document.createTextNode(label));parent.append(l)}
function button(parent,label,onclick,cls){const b=el('button',label,cls);b.onclick=onclick;parent.append(b);return b}
function heading(title,sub){const p=$('panel');p.replaceChildren(el('h2',title),el('p',sub,'sub'));return p}
// MARK: Complete site controls and a structured page builder
let selectedPage='home',translationLanguage='de';
const colorLabels={heading:'Überschriften',text:'Fließtext',panelStart:'Fensterinhalt · Anfang',panelEnd:'Fensterinhalt · Ende',dockStart:'Symbole · Anfang',dockEnd:'Symbole · Ende',menuStart:'Menüleiste · Anfang',menuEnd:'Menüleiste · Ende',menuText:'Menü- und Fenstertitel',titleStart:'Titelleiste · Anfang',titleEnd:'Titelleiste · Ende',footer:'Fußzeile · Hintergrund',footerText:'Fußzeile · Text',heroText:'Begrüßung auf dem Desktop'};
const blockNames={heading:'Überschrift',text:'Text',image:'Bild',button:'Schaltfläche / Link',list:'Liste',callout:'Hinweisbox',divider:'Trennlinie',spacer:'Abstand',details:'Aufklappbarer Abschnitt'};
function select(parent,label,value,options,onchange){const id='f-'+uuid(),l=el('label',label),s=el('select');l.htmlFor=id;s.id=id;for(const [v,n]of options)s.append(new Option(n,v));s.value=String(value);s.onchange=()=>{history();onchange(s.value)};parent.append(l,s);return s}
function number(parent,label,obj,key,min,max,step=1){const n=field(parent,label,obj[key],v=>obj[key]=v,'number');n.min=min;n.max=max;n.step=step;return n}
function group(parent,title){const d=el('div',undefined,'section-card');d.append(el('h3',title));parent.append(d);return d}
function move(items,index,delta){history();[items[index],items[index+delta]]=[items[index+delta],items[index]];render()}
function moveButtons(parent,items,index){button(parent,'↑',()=>move(items,index,-1)).disabled=index===0;button(parent,'↓',()=>move(items,index,1)).disabled=index===items.length-1}
function imagePicker(parent,label,value,set){const opts=[['','Kein Bild'],...config.media.map(m=>['media:'+m.id,m.name])];if(value&&!value.startsWith('media:'))opts.push([value,'Externes Bild']);select(parent,label,value,opts,v=>set(v));const url=field(parent,'Oder HTTPS-Bildadresse',value.startsWith('https://')?value:'',v=>set(v),'url');url.placeholder='https://…';parent.append(el('p','Hochgeladene Bilder findest du unter „Medien“. Externe Bilder werden direkt vom Anbieter geladen.','help'))}
function linkEditor(parent,links){links.forEach((l,i)=>{const row=group(parent,'Link '+(i+1));field(row,'Linktext',l.title,v=>l.title=v);field(row,'Adresse oder #seitenkennung',l.url,v=>l.url=v);check(row,'Externe Adresse in neuem Tab öffnen',l.newTab??true,v=>l.newTab=v);button(row,'Link entfernen',()=>{history();links.splice(i,1);render()},'danger')});button(parent,'＋ Link hinzufügen',()=>{history();links.push({title:'Neuer Link',url:'#'+config.homePage,newTab:true});render()})}
function render(){if(config)document.documentElement.dataset.theme=config.appearance.theme||'classic';disposeAdvanced();disposeSource();document.querySelectorAll('[data-section]').forEach(b=>b.classList.toggle('active',b.dataset.section===section));let p;
 if(section==='snowengine'){const p=heading('SnowEngine','System Control Center · Developer access');const grid=el('div',undefined,'studio-grid');const stamp=el('p','Systemstatus wird abgefragt …','note');const details=el('details');details.append(el('summary','Erweiterte Diagnose'));const raw=el('pre');details.append(raw);let running=false;const refresh=async()=>{if(running)return;running=true;try{const d=await api('/api/editor/snowengine');if(!grid.isConnected)return;grid.replaceChildren();const tile=(name,value,description,good)=>{const c=el('div',undefined,'section-card');c.style.padding='16px';c.append(el('h3',name));const v=el('h2',value);v.style.color=good===true?'#16834a':good===false?'#b44b30':'inherit';c.append(v,el('p',description,'note'));grid.append(c)};for(const [name,x] of [['Vercel',d.vercel],['ChatGPT Work',d.work]]){const ok=x?.healthVerified===true?true:x?.httpStatus>=400||!x?.httpStatus?false:undefined;tile(name,Number.isFinite(x?.latencyMs)?x.latencyMs+' ms':'Nicht erreichbar',x?.httpStatus?'HTTP '+x.httpStatus+(x.healthVerified?' · Health bestätigt':' · Health nicht bestätigt'):'Keine Antwort',ok)}tile('Neon-Datenbank',d.database?.querySucceeded?'Verbunden':'Fehler','Datenbankabfrage · '+(d.database?.latencyMs??'—')+' ms',d.database?.querySucceeded);tile('Synchronisierung',Number.isFinite(d.replication?.conflicts)?d.replication.conflicts+' Konflikte':'Unbekannt',d.replication?.mode==='bidirectional'?'Bidirektionaler Modus · kein Nachweis erfolgreicher Übertragung':String(d.replication?.mode||'Unbekannt'),d.replication?.conflicts>0?false:undefined);tile('Replikationswarteschlange',Number.isFinite(d.replication?.pending)?String(d.replication.pending):'Unbekannt','Lokale ausstehende Einträge · '+(d.replication?.bootstrap||'Bootstrap unbekannt'));tile('Letzte Übertragung','Nicht nachgewiesen','Kein bestätigter Übertragungszeitpunkt verfügbar');for(const [name,x] of [['GitHub',d.github],['Ressourcenverbrauch',d.resourceUsage],['Serverprotokolle',d.providerLogs]])tile(name,x?.deployedCommit?x.deployedCommit.slice(0,12):'Nicht verfügbar',x?.deployedCommit?'Commit dieses Deployments · keine GitHub-Live-Telemetrie':x?.status||'Keine Telemetrie');stamp.textContent='Letzte Messung: '+new Date(d.checkedAt).toLocaleString();raw.textContent=JSON.stringify(d,null,2)}catch(e){grid.replaceChildren();stamp.textContent='Keine aktuellen Messwerte · Abfrage fehlgeschlagen: '+e.message}finally{running=false}};button(p,'Aktualisieren',refresh);p.append(grid,stamp,details);refresh();const timer=setInterval(()=>{if(!grid.isConnected){clearInterval(timer);return}if(!document.hidden)refresh()},30000);buttons();return}
 if(section==='passkeys'){renderPasskeys().catch(e=>status(e.message,true));buttons();return}
 if(section==='connection'){renderConnection().catch(e=>status(e.message,true));buttons();return}
 if(section==='app-access'){renderAppAccess().catch(e=>status(e.message,true));buttons();return}
 if(section==='news'){
  p=heading('News-Banner & Newsroom','Webseiten und RSS-Feeds gemeinsam verwalten. Änderungen wirken nach dem Veröffentlichen auf beide Bereiche.');
  const news=config.news;
  check(p,'Live-Newsbanner anzeigen',news.bannerEnabled,v=>news.bannerEnabled=v);
  check(p,'Newsquellen im Newsroom anzeigen',news.roomEnabled,v=>news.roomEnabled=v);
  p.append(el('p','Eine leere RSS-Adresse zeigt die Webseite im Newsroom nur als Quellenlink. Nur Apple-bezogene Überschriften werden aus Feeds übernommen. Nutzungsrechte bitte für jede Quelle klären.','help'));
  for(const [index,source]of news.sources.entries()){
   const card=group(p,source.name||'Neue Newsquelle');
   check(card,'Quelle aktiv',source.enabled,v=>source.enabled=v);
   field(card,'Anzeigename',source.name,v=>source.name=v).maxLength=80;
   field(card,'Webseite (HTTPS)',source.url,v=>source.url=v,'url');
   field(card,'RSS-/Atom-Feed (optional)',source.feed,v=>source.feed=v,'url');
   field(card,'Quellenfarbe',source.color,v=>source.color=v,'color');
   check(card,'Im News-Banner verwenden',source.banner,v=>source.banner=v);
   check(card,'Im Newsroom verwenden',source.newsroom,v=>source.newsroom=v);
   moveButtons(card,news.sources,index);
   button(card,'Quelle entfernen',()=>{history();news.sources.splice(index,1);render()},'danger');
  }
  button(p,'＋ Newsquelle hinzufügen',()=>{if(news.sources.length>=10)return status('Maximal zehn Newsquellen.',true);history();news.sources.push({id:'source-'+uuid().slice(0,12),name:'Neue Apple-Quelle',url:'https://www.apple.com/newsroom/',feed:'',color:'#5279aa',enabled:false,banner:true,newsroom:true});render()});
  p.append(el('p','Zum sofortigen Stoppen einer Quelle „Quelle aktiv“ ausschalten und anschließend „Veröffentlichen“ wählen. Bereits geöffnete Webseiten bitte neu laden.','note'));
 }
 if(section==='account-html'){
  p=heading('Anmeldung & Registrierung · HTML','Bearbeite den öffentlichen Bereich für Anmeldung und Registrierung. Die drei HTML-Kommentare platzieren die vorhandenen Passkey-Schaltflächen.');
  const source=field(p,'HTML',config.accountHTML||DEFAULT_ACCOUNT_HTML,value=>config.accountHTML=value,'textarea');
  source.maxLength=24000;source.rows=16;source.spellcheck=false;source.style.fontFamily='monospace';
  button(p,'Standard-HTML wiederherstellen',()=>{history();config.accountHTML='';render()});
  const preview=el('a','Kontovorschau öffnen ↗');preview.target='_blank';preview.rel='noopener';
  preview.onclick=event=>{event.preventDefault();const tab=window.open('about:blank','_blank');if(!tab){status('Bitte erlaube ein neues Fenster für die Vorschau.',true);return}tab.opener=null;save().then(saved=>{if(saved)tab.location.replace('/account?preview=1&revision='+saved.revision);else tab.close()}).catch(()=>tab.close())};
  preview.href='/account?preview=1';
  p.append(preview);
 }
 if(section==='source'){renderSource({panel:$('panel'),api,status}).catch(e=>status(e.message,true));buttons();return}
 if(isAdvanced(section)){renderAdvanced(section,{panel:$('panel'),getConfig:()=>config,permissions,api,history,changed,status,render,save}).catch(e=>status(e.message,true));buttons();return}
 if(section==='design')renderDesign({config,heading,group,el,select,check,field,button,history,render,status,preview:openDesignPreview});
 if(section==='general'){p=heading('Deine Webseite bearbeiten','Alle Änderungen bleiben ein privater Entwurf, bis du sie veröffentlichst.');const g=group(p,'Titel & Begrüßung');field(g,'Website-Titel / Browser-Tab',config.title,v=>config.title=v).maxLength=100;field(g,'Begrüßung',config.heading,v=>config.heading=v);field(g,'Beschreibung unter der Begrüßung',config.intro,v=>config.intro=v,'textarea');field(g,'Kleine Überschrift über der Begrüßung',config.identity.eyebrow,v=>config.identity.eyebrow=v);select(g,'Startseite',config.homePage,config.tabs.filter(t=>t.enabled).map(t=>[t.id,t.title]),v=>config.homePage=v);
 const seo=group(p,'Suchmaschinen');field(seo,'Seitenbeschreibung',config.seo.description,v=>config.seo.description=v,'textarea').maxLength=320;check(seo,'Suchmaschinen dürfen die Webseite indexieren',config.seo.indexable,v=>config.seo.indexable=v);seo.append(el('p','Die Beschreibung und der Indexierungshinweis werden mit der veröffentlichten Seite ausgeliefert. Suchmaschinen entscheiden selbst über die Anzeige.','help'));
 const access=group(p,'Dein Zugang');check(access,'Editor-Verknüpfung für freigegebene Bearbeiter anzeigen',config.showEditor,v=>config.showEditor=v);access.append(el('p','Der Editor bleibt über /editor erreichbar. Du und freigegebene Teammitglieder können Inhalte bearbeiten. Veröffentlichungsrechte hängen von der Teamrolle ab. Besucher sehen ausschließlich die veröffentlichte Webseite.','note'));
 }
 if(section==='tabs')renderPages();
 if(section==='type'){p=heading('Schrift & Fenster','Globale Vorgaben für Seiten und Inhaltsbausteine.');const a=config.appearance;select(p,'Schriftfamilie',a.font,[['classic','Klassisch · Lucida / Helvetica'],['system','Systemschrift'],['serif','Serifenschrift · Georgia'],['mono','Monospace']],v=>a.font=v);number(p,'Textgröße (px)',a,'fontSize',10,30);number(p,'Überschriftengröße (px)',a,'headingSize',16,54);number(p,'Zeilenabstand',a,'lineHeight',1,3,.1);number(p,'Fensterbreite (px)',a,'windowWidth',400,1500);number(p,'Innenabstand (px)',a,'padding',8,80);number(p,'Mindesthöhe des Inhalts (px)',a,'contentHeight',150,800);number(p,'Runde Fensterecken (px)',a,'windowRadius',0,32);check(p,'Fenster auf dem Desktop verschiebbar',a.draggable,v=>a.draggable=v);check(p,'Fensterschaltflächen anzeigen',a.showControls,v=>a.showControls=v);p.append(el('p','Auf kleinen Bildschirmen werden Breite und Abstände automatisch begrenzt. Prüfe längere Inhalte auch in der Smartphone-Vorschau.','note'));}
 if(section==='colors'){p=heading('Farben','Menü, Fenster, Inhalte und Dock einzeln gestalten.');field(p,'Akzentfarbe · aktive Tabs, Links und Schaltflächen',config.accent,v=>config.accent=v,'color');const grid=el('div',undefined,'settings-grid');for(const [k,label]of Object.entries(colorLabels)){const card=group(grid,label);field(card,'Farbwert',config.palette[k],v=>config.palette[k]=v,'color')}p.append(grid);button(p,'Standardfarben wiederherstellen',()=>{history();config.accent='#487eb8';config.palette={...PALETTE};render()});}
 if(section==='desktop'){p=heading('Hintergrund & Dock','Der bisherige Sternenhimmel ist weiterhin die Standardeinstellung.');const a=config.appearance;select(p,'Hintergrund',a.background,[['original','Original · Snow-Desktop-Sternenhimmel'],['solid','Einfarbig'],['gradient','Farbverlauf'],['image','Eigenes Bild']],v=>{a.background=v;render()});if(a.background!=='original')field(p,'Hintergrundfarbe',a.backgroundColor,v=>a.backgroundColor=v,'color');if(a.background==='gradient')field(p,'Zweite Verlaufsfarbe',a.gradientEnd,v=>a.gradientEnd=v,'color');if(a.background==='image'){imagePicker(p,'Hintergrundbild',a.backgroundImage,v=>a.backgroundImage=v);select(p,'Bildanpassung',a.backgroundFit,[['cover','Fläche füllen'],['contain','Ganzes Bild anzeigen']],v=>a.backgroundFit=v)}
 const stars=group(p,'Sterne');check(stars,'Sterne anzeigen',a.stars,v=>a.stars=v);check(stars,'Sterne animieren',a.animateStars,v=>a.animateStars=v);number(stars,'Anzahl',a,'starCount',0,800);number(stars,'Deckkraft (%)',a,'starOpacity',0,100);stars.append(el('p','Die Systemeinstellung für reduzierte Bewegung wird automatisch berücksichtigt.','help'));
 const dock=group(p,'Dock');check(dock,'Dock anzeigen',a.showDock,v=>a.showDock=v);number(dock,'Symbolgröße (px)',a,'dockSize',32,86);number(dock,'Abstand zwischen Symbolen (px)',a,'dockGap',4,32);check(dock,'Erstes Symbol im klassischen Finder-Stil',a.firstIconClassic,v=>a.firstIconClassic=v);check(dock,'Beschriftungen unter den Symbolen',a.dockLabels,v=>a.dockLabels=v);check(dock,'Symbole beim Darüberfahren vergrößern',a.dockHover,v=>a.dockHover=v);check(dock,'Hinweis über dem Dock anzeigen',a.showHint,v=>a.showHint=v);field(dock,'Eigener Dock-Hinweis (leer = automatische Übersetzung)',config.identity.hint,v=>config.identity.hint=v);
 }
 if(section==='navigation'){p=heading('Menü, Fußzeile & Uhr','Beschriftungen und sichtbare Elemente auf deiner Webseite.');const a=config.appearance,g=group(p,'Menü & Begrüßung');field(g,'Symbol links in der Menüleiste',config.identity.symbol,v=>config.identity.symbol=v).maxLength=12;field(g,'Text der Startseiten-Schaltfläche (leer = automatisch)',config.identity.menuHome,v=>config.identity.menuHome=v);check(g,'Begrüßung auf dem Desktop anzeigen',a.showHero,v=>a.showHero=v);check(g,'Seitennavigation im Fenster anzeigen',a.showToolbar,v=>a.showToolbar=v);
 const f=group(p,'Fußzeile');check(f,'Fußzeile anzeigen',a.showFooter,v=>a.showFooter=v);field(f,'Linker Text (leer = Website-Titel)',config.identity.footerText,v=>config.identity.footerText=v);field(f,'Rechter Text',config.identity.footerNote,v=>config.identity.footerNote=v);linkEditor(f,config.footerLinks);
 const c=group(p,'Live-Uhr');check(c,'Uhrzeit anzeigen',config.clock.show,v=>config.clock.show=v);check(c,'Sekunden anzeigen',config.clock.seconds,v=>config.clock.seconds=v);check(c,'12-Stunden-Format',config.clock.hour12,v=>config.clock.hour12=v);check(c,'Datum neben der Uhrzeit anzeigen',config.clock.date,v=>config.clock.date=v);field(c,'Zeitzone (leer = Gerät des Besuchers)',config.clock.timeZone,v=>config.clock.timeZone=v,'text','Zum Beispiel Europe/Berlin, Asia/Tokyo oder America/New_York.');}
 if(section==='media')renderMedia();
 if(section==='languages')renderLanguages();
 if(section==='team')renderTeam();
 if(section==='versions'){p=heading('Gespeicherte Versionen','Einen früheren Stand als privaten Entwurf laden. Erst Veröffentlichen macht ihn öffentlich.');const list=el('div');p.append(list);loadVersions(list)}
 if(section==='data'){p=heading('Sicherung & Import','Die Sicherung enthält alle Einstellungen, Seiten, Bausteine, hochgeladenen Bilder und Übersetzungen.');button(p,'Gesamte Webseite als JSON exportieren',exportConfig);const upload=el('input');upload.type='file';upload.accept='.json,application/json';upload.id='jsonUpload';const label=el('label','Sicherung aus Datei laden');label.htmlFor=upload.id;p.append(label,upload);upload.onchange=async()=>{try{if(upload.files[0].size>1600000)throw Error('Datei zu groß.');const value=JSON.parse(await upload.files[0].text());const next=normalizeConfig(value);history();config=next;render();status('Sicherung als Entwurf geladen.')}catch(e){status('Import fehlgeschlagen: '+e.message,true)}};
 const input=field(p,'Oder JSON einfügen','',()=>{},'textarea');input.className='code';input.oninput=null;button(p,'JSON als Entwurf laden',()=>{try{const next=normalizeConfig(JSON.parse(input.value));history();config=next;render();status('Import geladen · Wird als Entwurf gespeichert.')}catch(e){status('Import fehlgeschlagen: '+e.message,true)}});p.append(el('p','Die Sicherung umfasst deine Inhalte und Einstellungen, nicht Hosting-Zugangsdaten oder die gesamte Versionsdatenbank. Eigene HTML/CSS/JavaScript-Funktionen laufen isoliert; neue Serverfunktionen, Zahlungsdienste oder Datenbanken benötigen zusätzliche technische Einrichtung.','note'));}
 buttons();
}
function renderPages(){const p=heading('Seiten & Bausteine','Seiten anlegen, duplizieren, sortieren und mit eigenen Inhalten füllen.');const picker=el('select');picker.id='pagePicker';for(const tab of config.tabs)picker.append(new Option(tab.title+(tab.enabled?'':' · ausgeblendet'),tab.id));if(!config.tabs.some(t=>t.id===selectedPage))selectedPage=config.tabs[0].id;picker.value=selectedPage;const pl=el('label','Seite bearbeiten');pl.htmlFor=picker.id;p.append(pl,picker);picker.onchange=()=>{selectedPage=picker.value;render()};
 const create=el('div',undefined,'template-grid');for(const [kind,label]of [['blocks','＋ Baukasten-Seite'],['text','＋ Textseite'],['links','＋ Linksammlung'],['html','＋ HTML-Funktion']])button(create,label,()=>addTab(kind));p.append(create);
 const tab=config.tabs.find(t=>t.id===selectedPage),index=config.tabs.indexOf(tab);const tools=el('div',undefined,'tabTools');moveButtons(tools,config.tabs,index);button(tools,'Duplizieren',()=>duplicatePage(tab));button(tools,'Seite entfernen',()=>{if(config.tabs.length===1)return status('Mindestens eine Seite muss bleiben.',true);if(!confirm('„'+tab.title+'“ aus dem Entwurf entfernen? Frühere Versionen bleiben erhalten.'))return;history();config.tabs.splice(index,1);selectedPage=config.tabs[0].id;if(config.homePage===tab.id)config.homePage=config.tabs.find(t=>t.enabled)?.id||'';render()},'danger');p.append(tools);p.append(el('p','Direktlink: '+location.origin+'/#'+tab.id,'help'));
 const basic=group(p,'Seiteneinstellungen');field(basic,'Seitentitel',tab.title,v=>tab.title=v).maxLength=100;field(basic,'Symbol (Emoji oder Zeichen)',tab.icon,v=>tab.icon=v).maxLength=12;field(basic,'Eigene Symbolfarbe',tab.color||config.palette.dockEnd,v=>tab.color=v,'color');if(tab.color)button(basic,'Gemeinsame Symbolfarbe verwenden',()=>{history();delete tab.color;render()});check(basic,'Seite für Besucher anzeigen',tab.enabled,v=>{tab.enabled=v;if(!v&&config.homePage===tab.id)config.homePage=config.tabs.find(t=>t.enabled)?.id||''});check(basic,'Seitentitel im Inhalt anzeigen',tab.showTitle,v=>tab.showTitle=v);select(basic,'Textausrichtung',tab.align,[['left','Links'],['center','Mittig'],['right','Rechts']],v=>tab.align=v);
 select(basic,'Seitentyp',tab.kind,[['text','Textseite'],['blocks','Seitenbaukasten'],['links','Linksammlung'],['html','Eigene HTML/CSS/JavaScript-Funktion']],v=>{tab.kind=v;tab.blocks||=[];tab.links||=[];render()});
 const body=field(p,tab.kind==='html'?'Vollständiger HTML-Code':'Einleitung / Seiteninhalt',tab.body,v=>tab.body=v,'textarea');if(tab.kind==='html'){body.className='code';number(p,'Höhe der eigenen Funktion (px)',tab,'frameHeight',150,1200);p.append(el('p','HTML, CSS und JavaScript werden im isolierten Funktionsfenster ausgeführt. Der Code erhält keinen Zugriff auf Eigentümer-Anmeldung oder Editor. Verwende Bausteine für normale Texte und Bilder.','note'));}
 const photo=group(p,'Seitenbild / Profilfoto');imagePicker(photo,'Bild auswählen',tab.image||'',v=>tab.image=v);field(photo,'Bildbeschreibung',tab.imageAlt||'',v=>tab.imageAlt=v);button(photo,'Bild hochladen / Medien öffnen',()=>{section='media';render()});photo.append(el('p','Auf HTML-Seiten ersetzt das Seitenbild das erste Bild. Ohne vorhandenes Bild wird es oberhalb ergänzt.','help'));
 if(tab.kind==='links')linkEditor(p,tab.links);
 if(tab.kind==='blocks'){const layout=group(p,'Baustein-Layout');select(layout,'Spalten auf großen Bildschirmen',tab.columns,[['1','Eine Spalte'],['2','Zwei Spalten'],['3','Drei Spalten']],v=>tab.columns=Number(v));number(layout,'Abstand zwischen Bausteinen (px)',tab,'gap',0,60);layout.append(el('p','Auf Smartphones stehen Bausteine untereinander. Einzelne Bausteine können über alle Spalten gehen.','help'));
 for(const [i,b]of tab.blocks.entries())renderBlockEditor(p,tab,b,i);
 const add=group(p,'Baustein hinzufügen');for(const [type,name]of Object.entries(blockNames))button(add,'＋ '+name,()=>{if(tab.blocks.length>=60)return status('Maximal 60 Bausteine pro Seite.',true);history();tab.blocks.push(newBlock(type));render()},'block-add');}
}
function newBlock(type){return{id:'block-'+uuid().slice(0,12),type,title:type==='heading'?'Neue Überschrift':type==='button'?'Mehr erfahren':type==='details'?'Deine Frage':'',text:['text','callout','list','details'].includes(type)?'Dein Text.':'',url:type==='button'?'#'+config.homePage:'',src:'',alt:'',caption:'',align:'left',level:'h3',width:100,height:24,tone:'neutral',wide:false,newTab:true,enabled:true}}
function renderBlockEditor(parent,tab,b,index){const card=el('details',undefined,'section-card block-editor');card.open=true;card.append(el('summary',(index+1)+'. '+blockNames[b.type]));const tools=el('div',undefined,'tabTools');moveButtons(tools,tab.blocks,index);button(tools,'Duplizieren',()=>{history();const copied=copy(b);copied.id='block-'+uuid().slice(0,12);tab.blocks.splice(index+1,0,copied);copyTranslations(b.id,copied.id);render()});button(tools,'Entfernen',()=>{history();tab.blocks.splice(index,1);render()},'danger');card.append(tools);
 check(card,'Baustein sichtbar',b.enabled,v=>b.enabled=v);check(card,'Über alle Spalten anzeigen',b.wide,v=>b.wide=v);select(card,'Ausrichtung',b.align,[['left','Links'],['center','Mittig'],['right','Rechts']],v=>b.align=v);
 if(['heading','button','callout','details'].includes(b.type))field(card,b.type==='details'?'Frage / Zusammenfassung':'Titel / Beschriftung',b.title,v=>b.title=v);
 if(['text','list','callout','details'].includes(b.type))field(card,b.type==='list'?'Ein Listeneintrag pro Zeile':'Text',b.text,v=>b.text=v,'textarea');
 if(b.type==='heading')select(card,'Überschriftenebene',b.level,[['h2','H2 · Abschnitt'],['h3','H3 · Unterabschnitt'],['h4','H4 · Detail']],v=>b.level=v);
 if(b.type==='button'){field(card,'Zieladresse oder #seitenkennung',b.url,v=>b.url=v);check(card,'Externe Adresse in neuem Tab öffnen',b.newTab,v=>b.newTab=v)}
 if(b.type==='image'){imagePicker(card,'Bild auswählen',b.src,v=>b.src=v);field(card,'Bildbeschreibung (Alternativtext)',b.alt,v=>b.alt=v);field(card,'Bildunterschrift',b.caption,v=>b.caption=v);number(card,'Bildbreite (%)',b,'width',10,100)}
 if(b.type==='callout')select(card,'Hinweisfarbe',b.tone,[['neutral','Neutral'],['info','Information'],['success','Erfolg'],['warning','Wichtiger Hinweis']],v=>b.tone=v);
 if(b.type==='spacer')number(card,'Abstandshöhe (px)',b,'height',4,200);
 parent.append(card);
}
function copyTranslations(oldId,newId){for(const values of Object.values(config.translations))for(const [key,v]of Object.entries({...values}))if(key.startsWith(oldId+'.'))values[newId+key.slice(oldId.length)]=v}
function addTab(kind){if(config.tabs.length>=40)return status('Bis zu 40 Seiten möglich.',true);history();const tab={id:'seite-'+uuid().slice(0,12),title:'Neue Seite',icon:'✦',kind,body:'',enabled:true,showTitle:true,align:'left',columns:1,gap:16,frameHeight:360,blocks:[]};if(kind==='links')tab.links=[];if(kind==='text')tab.body='Hier beginnt dein neuer Bereich.';if(kind==='blocks')tab.blocks=[newBlock('text')];if(kind==='html')tab.body='<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px system-ui;padding:24px;color:#303c4d}</style><h1>Meine Funktion</h1><p>Dein HTML, CSS und JavaScript.</p></html>';config.tabs.push(tab);selectedPage=tab.id;render()}
function duplicatePage(tab){if(config.tabs.length>=40)return status('Bis zu 40 Seiten möglich.',true);history();const next=copy(tab);next.id='seite-'+uuid().slice(0,12);next.title+=' · Kopie';copyTranslations(tab.id,next.id);next.blocks.forEach(b=>{const old=b.id;b.id='block-'+uuid().slice(0,12);copyTranslations(old,b.id)});config.tabs.push(next);selectedPage=next.id;render()}
function renderMedia(){const p=heading('Deine Bilder','Bilder werden als Teil deiner Website dauerhaft gespeichert und in Versionen gesichert.');p.append(el('p','Bis zu 8 Bilder. Uploads werden auf maximal 1.600 Pixel und etwa 140 KB optimiert. Für größere Bildsammlungen kannst du in Bausteinen externe HTTPS-Adressen verwenden.','note'));const label=el('label','Bild hochladen (JPEG, PNG oder WebP)'),input=el('input');input.id='mediaUpload';label.htmlFor=input.id;input.type='file';input.accept='image/jpeg,image/png,image/webp';p.append(label,input);input.onchange=async()=>{const f=input.files[0];if(!f)return;input.disabled=true;try{if(config.media.length>=8)throw Error('Bitte zuerst ein nicht verwendetes Bild entfernen.');if(f.size>15000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error('Bitte JPEG, PNG oder WebP bis 15 MB auswählen.');const data=await optimizeImage(f);history();config.media.push({id:'bild-'+uuid().slice(0,12),name:f.name.slice(0,150),data});render();status('Bild hinzugefügt · Wird im Entwurf gespeichert.')}catch(e){status(e.message,true);input.disabled=false}};
 const grid=el('div',undefined,'settings-grid');for(const m of config.media){const card=group(grid,m.name),img=el('img');img.src=m.data;img.alt=m.name;img.className='media-thumb';card.append(img);card.append(el('p','Code-Verweis: media:'+m.id,'help'));field(card,'Bildname',m.name,v=>m.name=v);button(card,'Bild entfernen',()=>{const ref='media:'+m.id;if(config.appearance.backgroundImage===ref||config.tabs.some(t=>t.blocks.some(b=>b.src===ref)))return status('Dieses Bild wird verwendet. Entferne zuerst seine Zuordnung im Hintergrund oder Baustein.',true);history();config.media=config.media.filter(x=>x.id!==m.id);render()},'danger')}p.append(grid);}
async function optimizeImage(file){const bitmap=await createImageBitmap(file);try{let scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),quality=.85,data='';const canvas=document.createElement('canvas');for(let i=0;i<12;i++){canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/webp',quality);if(data.length<=190000)return data;quality=Math.max(.45,quality-.1);scale*=.85}throw Error('Das Bild ist zu groß. Bitte eine kleinere Datei verwenden.')}finally{bitmap.close()}}
function renderLanguages(){const p=heading('Sprachen & Übersetzungen','Besucherland automatisch erkennen oder eine feste Startsprache festlegen. Die manuelle Auswahl auf der Webseite hat immer Vorrang.');const loc=config.locale;select(p,'Startsprache für neue Besucher',loc.default,[['auto','Automatisch nach Besucherland (Browser als Ersatz)'],...loc.enabled.map(k=>[k,LANGUAGES[k]])],v=>loc.default=v);select(p,'Ersatzsprache',loc.fallback,loc.enabled.map(k=>[k,LANGUAGES[k]]),v=>loc.fallback=v);const enabled=group(p,'Verfügbare Sprachen');for(const [code,name]of Object.entries(LANGUAGES))check(enabled,name,loc.enabled.includes(code),v=>{if(!v&&loc.enabled.length===1){status('Mindestens eine Sprache muss bleiben.',true);render();return}loc.enabled=v?[...loc.enabled,code]:loc.enabled.filter(x=>x!==code);if(!loc.enabled.includes(loc.fallback))loc.fallback=loc.enabled[0];if(loc.default!=='auto'&&!loc.enabled.includes(loc.default))loc.default='auto';render()});p.append(el('p','Eine gespeicherte manuelle Besucherauswahl hat Vorrang. Eigene Texte werden ohne hinterlegte Übersetzung im Original angezeigt. Es werden keine kostenpflichtigen Übersetzungsdienste aufgerufen.','note'));
 const lang=el('select');lang.id='translationLanguage';for(const [code,name]of Object.entries(LANGUAGES))lang.append(new Option(name,code));lang.value=translationLanguage;const label=el('label','Inhalt übersetzen für');label.htmlFor=lang.id;p.append(label,lang);const box=el('div');p.append(box);
 const draw=()=>{translationLanguage=lang.value;box.replaceChildren();const entries=[['heading','Begrüßung',config.heading],['intro','Beschreibung',config.intro],['banner.text','Mitteilungsbanner',config.banner.text],...Object.entries(config.identity).filter(([k])=>k!=='symbol').map(([k,v])=>['identity.'+k,'Beschriftung: '+({eyebrow:'Kleine Überschrift',menuHome:'Startseite',footerText:'Fußzeile links',footerNote:'Fußzeile rechts',hint:'Dock-Hinweis'}[k]),v]),...config.footerLinks.map((l,i)=>['footer.link.'+i,'Fußzeilen-Link: '+l.title,l.title]),...config.tabs.flatMap(t=>[[t.id+'.title',t.title+' · Titel',t.title],...(t.kind==='html'?[]:[[t.id+'.body',t.title+' · Inhalt',t.body]]),...(t.links||[]).map((l,i)=>[t.id+'.link.'+i,t.title+' · Link '+l.title,l.title]),...t.blocks.flatMap(b=>['title','text','alt','caption'].filter(k=>b[k]).map(k=>[b.id+'.'+k,t.title+' · '+blockNames[b.type]+' · '+({title:'Titel',text:'Text',alt:'Bildbeschreibung',caption:'Bildunterschrift'}[k]),b[k]]))])];for(const [key,label,original]of entries){const input=field(box,label,config.translations[lang.value]?.[key]||'',v=>{config.translations[lang.value]||={};config.translations[lang.value][key]=v},key.endsWith('.body')||key.endsWith('.text')?'textarea':'text');input.placeholder=original}};lang.onchange=draw;draw();
}
async function save(publish=false,automatic=false){
 clearTimeout(saveTimer);
 const task=async()=>{
  if(conflict)return null;
  if(automatic&&!dirty)return {revision};
  let snapshot;try{snapshot=normalizeConfig(config)}catch(error){status('Entwurf noch nicht gespeichert: '+error.message,true);return null}
  const atChange=changeId;busy=true;buttons();status(publish?'Wird veröffentlicht …':'Entwurf wird gespeichert …');
  try{
   const result=await api('/api/editor/'+(publish?'publish':'save'),{config:snapshot,revision});revision=result.revision;
   if(publish)publishedRevision=revision;
   dirty=atChange!==changeId;
   status((publish?'Veröffentlicht':automatic?'Automatisch gespeichert':'Entwurf gespeichert')+' · Version #'+revision+(dirty?' · Weitere Änderungen noch offen':''));
   if(dirty&&!conflict){clearTimeout(saveTimer);saveTimer=setTimeout(()=>save(false,true),1200)}
   return result;
  }catch(error){
   if(error.conflict){conflict=true;clearTimeout(saveTimer);$('conflictNotice').hidden=false;}
   status(error.message,true);return null;
  }finally{busy=false;buttons()}
 };
 const result=writeQueue.then(task);writeQueue=result.catch(()=>null);return result;
}

// MARK: Exact saved-revision preview, safe publication, and durable version restoration
function showDialog(id,focusId){$('editor').inert=true;document.querySelector('body>header').inert=true;$(id).hidden=false;$(focusId).focus()}
function closeDialog(id,returnId){$(id).hidden=true;$('editor').inert=false;document.querySelector('body>header').inert=false;if(id==='previewDialog'){onDesignPick=null;$('previewFrame').removeAttribute('src')}$(returnId).focus()}
$('save').onclick=()=>save();
async function openDesignPreview(route='/',external=false,viewport='all',onPick=null){
 const tab=external?window.open('about:blank','_blank'):null;
 if(external&&!tab){status('Bitte erlaube ein neues Fenster für die Kontovorschau.',true);return}
 if(tab)tab.opener=null;
 const result=await save();if(!result){tab?.close();return}
 const url=new URL(route,location.origin);url.searchParams.set('preview','1');url.searchParams.set('revision',result.revision);
 if(tab){tab.location.replace(url.href);return}
 onDesignPick=onPick;if(onPick)url.searchParams.set('inspect','1');
 $('previewFrame').src=url.href;$('externalPreview').href=url.href;$('previewRevision').textContent=onPick?'Klicke oder tippe auf das Element, das du gestalten möchtest.':'Gespeicherter Entwurf #'+result.revision;
 $(viewport==='mobile'?'previewMobile':viewport==='tablet'?'previewTablet':'previewDesktop').click();
 showDialog('previewDialog','closePreview');
}
window.addEventListener('message',event=>{
 if(!onDesignPick||event.source!==$('previewFrame').contentWindow||event.data?.type!=='snow-design-picked'||!validSelector(event.data.selector))return;
 const apply=onDesignPick;closeDialog('previewDialog','preview');apply(event.data.selector);
});
$('preview').onclick=()=>openDesignPreview();
$('closePreview').onclick=()=>closeDialog('previewDialog','preview');
for(const [id,mode]of [['previewDesktop',''],['previewTablet','tablet'],['previewMobile','mobile']])$(id).onclick=()=>{$('previewFrame').className=mode;for(const k of ['previewDesktop','previewTablet','previewMobile'])$(k).setAttribute('aria-pressed',String(k===id))};
$('publish').onclick=()=>showDialog('publishConfirm','cancelPublish');
$('cancelPublish').onclick=()=>closeDialog('publishConfirm','publish');
$('confirmPublish').onclick=async()=>{closeDialog('publishConfirm','publish');await save(true)};
$('undo').onclick=()=>{if(!undo.length)return;redo.push(copy(config));config=undo.pop();changed();render();status('Rückgängig · Entwurf wird gespeichert …')};
$('redo').onclick=()=>{if(!redo.length)return;undo.push(copy(config));config=redo.pop();changed();render();status('Wiederholt · Entwurf wird gespeichert …')};
$('exportConflict').onclick=()=>exportConfig();
$('reloadConflict').onclick=()=>{if(!confirm('Ist deine Bearbeitung exportiert? Beim Neuladen werden ungespeicherte Änderungen verworfen.'))return;dirty=false;location.reload()};
$('helpToggle').onclick=()=>{$('helpBox').hidden=!$('helpBox').hidden;$('helpToggle').setAttribute('aria-expanded',String(!$('helpBox').hidden))};

function exportConfig(){const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}));a.download='snowdesktop-inhalte.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function loadVersions(list,before=null){
 const loading=el('p','Versionen werden geladen …');list.append(loading);
 try{
  const result=await api('/api/editor/versions'+(before?'?before='+before:''));loading.remove();
  for(const v of result.versions){
   const row=el('div',undefined,'version');row.append(el('span','#'+v.revision+' · '+(v.kind==='publish'?'Veröffentlicht':v.kind==='initial'?'Ausgangsstand':'Entwurf')+(v.created_at?' · '+new Date(v.created_at).toLocaleString('de-DE'):'')));
   button(row,'Als Entwurf wiederherstellen',async()=>{try{const old=await api('/api/editor/version?id='+v.revision);history();config=normalizeConfig(old.config);render();status('Version #'+v.revision+' wiederhergestellt · Wird als privater Entwurf gespeichert …')}catch(error){status(error.message,true)}});list.append(row);
  }
  if(result.nextBefore)button(list,'Ältere Versionen laden',event=>{event?.currentTarget?.remove();loadVersions(list,result.nextBefore)});
 }catch(error){loading.textContent=error.message}
}

// MARK: Keyboard navigation and startup
for(const id of ['publishConfirm','previewDialog'])$(id).addEventListener('keydown',event=>{
 if(event.key==='Escape'){closeDialog(id,id==='previewDialog'?'preview':'publish');event.preventDefault();return}
 if(event.key!=='Tab')return;
 const focusable=[...$(id).querySelectorAll('button,a[href],iframe')].filter(n=>!n.disabled),first=focusable[0],last=focusable.at(-1);
 if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
});
document.querySelectorAll('[data-section]').forEach(button=>button.onclick=()=>{if(section==='source'&&!canLeaveSource())return;section=button.dataset.section;render()});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();save()}});
api('/api/editor').then(result=>{config=normalizeConfig(result.config);permissions=result.permissions||{owner:true,canPublish:true};$('teamNav').hidden=!permissions.owner;document.querySelector('.signed').textContent=permissions.owner?'Eigentümer · Teamverwaltung freigeschaltet':permissions.canPublish?'Team · Bearbeiten & Veröffentlichen':'Team · Entwürfe bearbeiten';revision=result.revision;publishedRevision=result.publishedRevision;$('editor').hidden=false;render();status('Geladen · Änderungen werden automatisch als Entwurf gespeichert.');if(permissions.owner)api('/api/editor/operations').then(s=>{if(s.maintenance.enabled||s.lastRun?.ok===false){const n=$('operationsNotice');n.hidden=false;n.append(el('p',s.maintenance.enabled?'Wartungsschutz ist aktiv. Details und geprüfte Freigabe findest du unter Wartung & Aufgaben.':'Die letzte Wartungsprüfung hat ein Problem gemeldet. Bitte das Wartungsprotokoll prüfen.'));button(n,'Wartung öffnen',()=>{section='operations';render()})}}).catch(()=>{})}).catch(error=>{$('loadError').hidden=false;$('loadError').textContent=error.message});

// MARK: Membership changes take effect immediately and are never part of content imports
async function renderTeam(){const p=heading('Team & Rechte','Du kannst drei Freunde zur gemeinsamen Bearbeitung hinzufügen. Nur du verwaltest diese Zugänge.');p.append(el('p','Hier eingegebene Adressen müssen exakt zur E-Mail des jeweiligen ChatGPT-Kontos passen. Bei „Mit Apple anmelden“ kann das eine privaterelay.appleid.com-Adresse sein. Rechte gelten sofort, unabhängig von Entwürfen und Veröffentlichung. Es wird keine automatische E-Mail verschickt.','note'));
 const link=el('a','Editor öffnen / Link weitergeben ↗');link.href=location.origin+'/editor';link.target='_blank';link.rel='noopener';p.append(link);p.append(el('p','Website-Inhalte und Einstellungen werden gemeinsam bearbeitet. Gleichzeitige Änderungen sind durch Versionskonflikte geschützt. Hosting, Domain und das ChatGPT-Projekt selbst werden durch diese Zugänge nicht freigegeben.','help'));
 const list=el('div');p.append(list);try{const result=await api('/api/editor/team');if(section!=='team')return;for(const m of result.members){const card=group(list,m.email);card.append(el('p',(m.active?'Aktiv':'Zugang entzogen')+' · '+(m.role==='publisher'?'Bearbeiten & Veröffentlichen':'Nur Entwürfe')+' · '+(m.hasSignedIn?'Konto bereits angemeldet':'Noch nicht angemeldet'),'help'));if(m.active){button(card,m.role==='publisher'?'Auf Entwürfe beschränken':'Veröffentlichen erlauben',()=>teamChange({action:'grant',email:m.email,role:m.role==='publisher'?'editor':'publisher'}));button(card,'Zugang entziehen',()=>{if(confirm('Bearbeitungszugriff für '+m.email+' sofort entziehen?'))teamChange({action:'revoke',email:m.email})},'danger')}else button(card,'Wieder freigeben',()=>teamChange({action:'grant',email:m.email,role:m.role}))}
 const form=group(p,'Freund hinzufügen · '+result.members.filter(m=>m.active).length+' / '+result.limit+' aktiv');const email=field(form,'E-Mail des ChatGPT-Kontos','',()=>{},'email');email.oninput=null;const role=el('select');role.id='newTeamRole';role.append(new Option('Bearbeiten & Veröffentlichen','publisher'),new Option('Nur Entwürfe bearbeiten','editor'));const label=el('label','Berechtigung');label.htmlFor=role.id;form.append(label,role);button(form,'Bearbeitungszugang freigeben',()=>teamChange({action:'grant',email:email.value,role:role.value}),'primary');
 }catch(e){list.append(el('p',e.message,'error-box'))}}
async function teamChange(body){try{await api('/api/editor/team',body);status('Teamzugang aktualisiert · Sofort wirksam.');render()}catch(e){status(e.message,true)}}

async function renderAppAccess(){
 const p=heading('Native App & Beta-Zugänge','Ein Code pro Person und Gerät. Zugangscodes sind Anmeldedaten und werden nur einmal angezeigt.');
 if(!permissions.owner){p.append(el('p','App-Zugänge verwaltet nur der Eigentümer.'));return}
 p.append(el('p','Beta-Zugänge erlauben Community-Teilnahme, aber keine Website-Bearbeitung. Ein eigener Eigentümerzugang besitzt deine bestehenden Rechte und darf nicht an Tester weitergegeben werden. Die native API benötigt eine öffentlich erreichbare Site.','note'));
 const connection=await api('/api/app-connection');if(section!=='app-access')return;p.append(el('p','Zentrale Serveradresse: '+connection.origin,'help'));button(p,'Webseitenadresse & App-Verbindung verwalten',()=>{section='connection';render()});
 const form=group(p,'App-Zugang erstellen');let label='',kind='beta',days=30;
 field(form,'Bezeichnung (z. B. Leon iPhone / Tester 1)',label,v=>label=v);
 select(form,'Zugriffsart',kind,[['beta','Beta-Tester · Community'],['self','Mein eigener Eigentümerzugang']],v=>kind=v);
 select(form,'Gültigkeit',String(days),[['7','7 Tage'],['30','30 Tage'],['90','90 Tage']],v=>days=Number(v));
 button(form,'Zugangscode erstellen',async()=>{const result=await api('/api/editor/app-access',{action:'create',label,kind,days});const box=group(p,'Zugangscode einmalig sichern');box.append(el('p','Gültig bis '+new Date(result.expiresAt).toLocaleString()));const code=el('textarea');code.readOnly=true;code.value=result.token;box.append(code);button(box,'Code kopieren',async()=>{await navigator.clipboard.writeText(result.token);status('Zugangscode kopiert. Nicht öffentlich teilen.');});status('App-Zugang angelegt. Den Code in der nativen App eingeben.');},'primary');
 const result=await api('/api/editor/app-access');if(section!=='app-access')return;for(const token of result.tokens){const box=group(p,token.label);box.append(el('p',(token.kind==='self'?'Eigentümer':'Beta-Tester')+' · gültig bis '+new Date(token.expires_at).toLocaleString()+(token.revoked_at?' · widerrufen':'')));if(!token.revoked_at)button(box,'Zugang widerrufen',async()=>{if(!confirm('Diesen App-Zugang widerrufen?'))return;await api('/api/editor/app-access',{action:'revoke',id:token.id});render();},'danger');}
}

// MARK: Independent passkey accounts and explicit server-side access approval
async function renderPasskeys(){
 const p=heading('Passkeys & Entwicklerfreigaben','Neue Konten erhalten keine Bearbeitungsrechte. Prüfe die Konto-ID mit der Person, bevor du Rechte vergibst.');
 const account=el('a','Eigenes Passkey-Konto einrichten / verwalten ↗');account.href='/account';account.target='_blank';account.rel='noopener';p.append(account);
 p.append(el('p','Der Passkey ist ein Anmeldeschlüssel, kein universeller Administrator-Schlüssel. Private Schlüssel bleiben beim Gerät oder Passwortmanager. Zusätzliche Domains lassen sich unter „Webseitenadresse & App“ kontrolliert freigeben; die ursprüngliche Anmeldedomain muss dafür erreichbar bleiben.','note'));
 if(!permissions.owner){p.append(el('p','Nur der Eigentümer kann Konten freigeben.'));return;}
 const data=await api('/api/editor/passkeys');if(section!=='passkeys')return;
 if(!data.users.length)p.append(el('p','Noch keine unabhängigen Passkey-Konten registriert.'));
 for(const u of data.users){const card=group(p,u.name);card.append(el('p','Konto-ID: '+u.id,'help'),el('p','Registriert: '+new Date(u.created_at).toLocaleString()+' · '+(u.active?'Aktiv':'Gesperrt')+' · '+u.role,'help'));
 if(u.role==='owner'){card.append(el('p','Eigentümerzugang – nur nach bestehender Eigentümeranmeldung erstellt.'));continue;}
 const role=el('select');role.setAttribute('aria-label','Berechtigung für '+u.name);for(const [value,label]of [['visitor','Benutzer · keine Entwicklerrechte'],['editor','Entwürfe bearbeiten'],['publisher','Bearbeiten & Veröffentlichen']])role.append(new Option(label,value));role.value=u.role;card.append(role);
 button(card,'Freigabe speichern',async()=>{if(!confirm('Konto-ID mit der Person geprüft? Berechtigung für '+u.name+' ändern?'))return;try{await api('/api/editor/passkeys',{id:u.id,role:role.value,active:true});status('Freigabe gespeichert. Die Person muss sich erneut anmelden.');render();}catch(e){status(e.message,true)}},'primary');
 if(u.active)button(card,'Konto sperren und Sitzungen beenden',async()=>{if(!confirm('Dieses Konto sperren?'))return;try{await api('/api/editor/passkeys',{id:u.id,role:u.role,active:false});render();}catch(e){status(e.message,true)}},'danger');
 }
}
async function renderConnection(){
 const p=heading('Webseitenadresse & App-Verbindung','Eine zentrale HTTPS-Adresse für neue App-Verbindungsinformationen. Die Einstellung benennt die Site nicht um und verschiebt keine Daten.');
 if(!permissions.owner){p.append(el('p','Nur der Eigentümer kann die Verbindung ändern.'));return;}
 const data=await api('/api/editor/connection');if(section!=='connection')return;
 const label=el('label','Zukünftige Webseitenadresse');label.htmlFor='connectionOrigin';const input=el('input');input.id='connectionOrigin';input.type='url';input.value=data.origin;p.append(label,input);
 p.append(el('p','Beim Speichern werden die Native-, Inhalts-, News- und Discovery-Adressen automatisch daraus gebildet. Hosting, Weiterleitungen, Server und App-Zugangscodes bleiben separat einzurichten. Vor der Umstellung muss die neue Adresse erreichbar sein.','help'));
 button(p,'Zentrale Adresse speichern',async()=>{try{if(new URL(input.value).origin!==location.origin&&!confirm('Die neue Domain muss bereits deine Site bereitstellen. App-Adressen umstellen? Passkeys der bisherigen Domain ziehen nicht automatisch mit.'))return;await api('/api/editor/connection',{origin:input.value});status('Adresse und zugehörige App-Endpunkte dauerhaft gespeichert.');render();}catch(e){status(e.message,true)}},'primary');
 const endpoints=group(p,'Aktuelle Verbindungsinformationen');for(const [k,v]of Object.entries(data))if(typeof v==='string'){const n=el('p',k+': '+v,'help');n.style.overflowWrap='anywhere';endpoints.append(n);}
 button(p,'Serveradresse kopieren',async()=>{try{await navigator.clipboard.writeText(data.origin);status('Serveradresse kopiert.');}catch(e){status(e.message,true)}});
 button(p,'App-Verbindung als JSON herunterladen',()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='snowdesktop-app-verbindung.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
 await renderAuthDomains(p);if(section!=='connection')return;
 p.append(el('p','Die bestehende Xcode-App muss ihre Serveradresse einmal separat übernehmen. Automatisches Lesen des Discovery-Endpunkts benötigt eine entsprechende App-Version. Eine nicht mehr erreichbare alte Domain kann keine neue Adresse mitteilen.','note'));
}

// MARK: Related origins require explicit owner enrollment on the same backend.
async function renderAuthDomains(p){
 const state=await api('/api/editor/auth-domains');if(section!=='connection')return;
 const box=group(p,'Passkeys bei einem Domainwechsel');
 box.append(el('p','Feste Anmeldedomain: '+state.primaryOrigin,'help'));
 box.append(el('p','Zusätzliche Domains können denselben Passkey verwenden, wenn sie dieselbe SnowDesktop-Datenbank nutzen, die bisherige Anmeldedomain erreichbar bleibt und der Browser Related Origin Requests unterstützt. Die App-Adresse allein erteilt keine Anmeldefreigabe.','note'));
 for(const domain of state.domains){const row=group(box,domain.origin);row.append(el('p',domain.verified_at?'Für Passkeys freigegeben':domain.expires>Date.now()?'Vorbereitet · Bestätigung auf neuer Domain ausstehend':'Vorbereitung abgelaufen','help'));button(row,'Domainfreigabe entfernen',async()=>{if(!confirm('Diese zusätzliche Domain sperren und ihre Passkey-Sitzungen beenden?'))return;try{await api('/api/editor/auth-domains',{action:'revoke',origin:domain.origin});render();}catch(e){status(e.message,true)}},'danger');}
 button(box,'Passkey-Domainwechsel vorbereiten',async()=>{try{const origin=document.getElementById('connectionOrigin').value;if(!confirm('Die angegebene neue Domain muss dieselbe SnowDesktop-Installation bereitstellen. Freigabe für diese Domain vorbereiten?'))return;const data=await api('/api/editor/auth-domains',{action:'prepare',origin});const result=group(box,'Neue Domain jetzt bestätigen');result.append(el('p','Gültig bis '+new Date(data.expires).toLocaleTimeString()+'. Öffne die neue Domain und bestätige dort die Freigabe. Der Link enthält einen einmaligen Freigabecode – nicht weitergeben.','help'));const link=el('a','Neue Domain öffnen und bestätigen ↗');link.href=data.activationURL;link.target='_blank';link.rel='noopener noreferrer';result.append(link);status('Vorbereitet. Auf der neuen Domain muss die Freigabe noch bestätigt werden.');}catch(e){status(e.message,true)}});
}
