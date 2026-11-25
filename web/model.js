import {normalizeDesign} from './design-rules.js';
// MARK: Shared schema and migration of saved website versions
export const APPLE_NEWS_SOURCES=[
 {id:'macrumors',name:'MacRumors',category:'macrumors',color:'#2873a8',url:'https://www.macrumors.com/',feed:'https://www.macrumors.com/macrumors.xml'},
 {id:'9to5mac',name:'9to5Mac',category:'9to5mac',color:'#df412e',url:'https://9to5mac.com/',feed:'https://9to5mac.com/feed/'},
 {id:'appleinsider',name:'AppleInsider',category:'appleinsider',color:'#34495e',url:'https://appleinsider.com/',feed:'https://appleinsider.com/rss/news/'},
 {id:'apple',name:'Apple Newsroom',category:'apple',color:'#707887',url:'https://www.apple.com/newsroom/',feed:'https://www.apple.com/newsroom/rss-feed.rss'}
];
export function safeNewsURL(value){
 try{const u=new URL(value);return typeof value==='string'&&value.length<=2048&&u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(u.hostname)&&!/(?:^|\.)(?:localhost|local|internal|test|invalid|example|lan|home|onion)$/.test(u.hostname)}catch{return false}
}
function appleNewsroom(body,settings){
 if(!/const SOURCES\s*=\s*\[/.test(body)||!body.includes('top-sites-grid'))return body;
 const sources=settings.roomEnabled?settings.sources.filter(s=>s.enabled&&s.newsroom):[];
 if(!body.includes('MARK: Top Sites headline tiles')){
  body=body.replace('    return {\n      title: first.title,',`    // MARK: Top Sites headline tiles
    const articles=data.items.filter(i=>typeof i.title==='string'&&safeUrl(i.link)).slice(0,3).map(i=>({title:i.title,url:safeUrl(i.link),image:null,date:i.pubDate||null}));
    return {
      articles,
      title: first.title,`)
   .replace('state.items = SOURCES.map((source, index) => {','state.items = SOURCES.flatMap((source, index) => {')
   .replace(/return \{\s*\.\.\.source,\s*article,\s*headline: article\?\.title \|\| source\.name,\s*link: article\?\.url \|\| source\.url,\s*image: article\?\.image \|\| null\s*\};/,`return (article?.articles?.length?article.articles:[article]).map((entry,tileIndex)=>({...source,id:source.id+'-'+tileIndex,article:entry,headline:entry?.title||source.name,link:entry?.url||source.url,image:null}));`);
 }
 if(!body.includes("const sourceCard=document.querySelectorAll"))body=body.replace(/const lastRow = items\.slice\(-4\);/,'const lastRow = items.slice(-(innerWidth<=600?2:4));')
  .replace('    container.appendChild(reflection);',`    const sourceCard=document.querySelectorAll('#sites .site-link')[items.length-lastRow.length+lastRow.indexOf(item)];
    if(sourceCard){const copy=sourceCard.cloneNode(true);copy.removeAttribute('href');copy.removeAttribute('target');copy.setAttribute('aria-hidden','true');reflection.appendChild(copy);}
    container.appendChild(reflection);`);

 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const buttons='<button data-category="all" class="active">Alle Apple-News</button>'+sources.map(s=>'<button data-category="'+s.id+'">'+escape(s.name)+'</button>').join('');
 return body.replace(/const SOURCES\s*=\s*\[[\s\S]*?\];/,()=> 'const SOURCES = '+JSON.stringify(sources.map(s=>({...s,category:s.id,feed:s.feed||null}))).replace(/</g,'\\u003c')+';')
  .replace(/(<nav\b[^>]*id="categories"[^>]*>)[\s\S]*?(<\/nav>)/,(_,start,end)=>start+buttons+end)
  .replace('SnowDesktop Newsroom · Aktuelle Nachrichten','SnowDesktop Newsroom · Aktuelle Apple-News')
  .replace('loaded + \" von \" + SOURCES.length +\n    \" Quellen mit aktuellen Schlagzeilen · \" +','loaded + \" aktuelle Apple-Meldungen · \" +')
  .replace('const REFRESH_MS = 5 * 60 * 1000;','const REFRESH_MS = 60 * 1000;')
  .replace(/<input\b[^>]*id="(?:topSearch|bottomSearch)"[^>]*>/gi,'')
  .replace(/document\.getElementById\(id\)\s*\.addEventListener/g,'document.getElementById(id)?.addEventListener');
}
export const LANGUAGES={de:'Deutsch',en:'English',th:'ไทย',fr:'Français',es:'Español',it:'Italiano',pt:'Português',nl:'Nederlands',pl:'Polski',tr:'Türkçe',ru:'Русский',ja:'日本語',ko:'한국어',zh:'中文',ar:'العربية'};
export const PALETTE={heading:'#303c4d',text:'#555555',panelStart:'#eeeeee',panelEnd:'#fafafa',dockStart:'#e0eeff',dockEnd:'#6990c8',menuStart:'#fafafa',menuEnd:'#a9acb7',menuText:'#222222',titleStart:'#ededed',titleEnd:'#b5b5b5',footer:'#e9e9e9',footerText:'#777777',heroText:'#ffffff'};
export const APPEARANCE={font:'classic',fontSize:14,lineHeight:1.9,headingSize:24,windowWidth:810,windowRadius:7,padding:30,contentHeight:320,dockSize:55,dockGap:12,dockLabels:false,dockHover:true,firstIconClassic:true,showHero:true,showDock:true,showToolbar:true,showFooter:true,showHint:true,showControls:true,draggable:true,background:'original',backgroundColor:'#160e33',gradientEnd:'#432563',backgroundImage:'',backgroundFit:'cover',stars:true,animateStars:true,starCount:400,starOpacity:80};
export const DEFAULT_CONFIG={schemaVersion:2,code:{enabled:false,files:[]},banner:{enabled:false,text:'',url:'',tone:'info',dismissible:true,start:'',end:''},title:'SnowDesktop',heading:'Hallo, Nostalgie.',intro:'Ein vertrauter Ort. Neue Möglichkeiten.',accent:'#487eb8',palette:{...PALETTE},appearance:{...APPEARANCE},showEditor:true,identity:{symbol:'❄',eyebrow:'SNOWDESKTOP',menuHome:'',footerText:'',footerNote:'SNOWDESKTOP · 2.0',hint:''},seo:{description:'Ein nostalgischer Desktop mit Platz für deine Ideen.',indexable:true},clock:{show:true,seconds:true,hour12:false,date:false,timeZone:''},locale:{default:'auto',fallback:'en',enabled:Object.keys(LANGUAGES)},homePage:'home',footerLinks:[],media:[],translations:{},tabs:[{id:'home',icon:'☻',title:'Schreibtisch',body:'Ein kleines Stück 2009.\n\nEin Universum voller Nostalgie und Platz für neue Ideen.',kind:'text'},{id:'discover',icon:'✧',title:'Entdecken',body:'Apple im Überblick',kind:'links',links:[{title:'Apple Support',url:'https://support.apple.com/de-de'}]},{id:'about',icon:'i',title:'Info',body:'SnowDesktop ist eine Hommage an Mac OS X Snow Leopard.\n\nSilberne Fenster. Ein glänzendes Dock. Und der Sternenhimmel von damals.\n\nEin unabhängiges Projekt. Kein Apple-Produkt.',kind:'text'}]};
export const DEFAULT_ACCOUNT_HTML = `<section class="account-action">
  <!-- snow:login -->
  <!-- snow:related-login -->
</section>
<section class="account-action">
  <!-- snow:register -->
  <p class="small">Dein Gerät bestätigt den Passkey mit Face ID, Touch ID oder Geräte-PIN. Danach gelangst du direkt zur Startseite. Ein zufälliger Kontoname wird automatisch angelegt.</p>
  <p class="small">Kein Klarname, keine E-Mail und keine Telefonnummer erforderlich.</p>
</section>`;
export function safeURL(value){try{const u=new URL(value);return typeof value==='string'&&value.length<2048&&['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}}
export function safeLink(value){return safeURL(value)||(typeof value==='string'&&/^#[a-z][a-z0-9-]{0,39}$/.test(value))}
export function safeImage(value){return typeof value==='string'&&(value===''||/^media:[a-z0-9-]+$/.test(value)||(safeURL(value)&&value.startsWith('https://')))}
const removedSource=l=>/newsroom|macrumors/i.test((l?.title||'')+' '+(l?.url||''));
export function normalizeConfig(input){
 const fail=m=>{throw Error(m)},obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const text=(v,max,label,required=false)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))fail(label+' ist ungültig.');return v};
 const color=v=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))fail('Bitte gültige Farben wie #487eb8 verwenden.');return v.toLowerCase()};
 const num=(v,min,max,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail(label+': erlaubt sind '+min+' bis '+max+'.');return v};
 const bool=v=>{if(typeof v!=='boolean')fail('Ungültiger Schalter.');return v};
 const choice=(v,values,label)=>{if(!values.includes(v))fail(label+' ist ungültig.');return v};
 const image=v=>{if(!safeImage(v))fail('Bilder benötigen eine HTTPS-Adresse oder eine Auswahl aus deinen Medien.');return v};
 if(!obj(input))fail('Bitte gültige Website-Inhalte eingeben.');
 // Upgrade legacy brand copy in stored editor documents. Lowercase origins and storage keys are stable identifiers.
 const serialized=JSON.stringify(input);
 if(/SnowDestop|Snow Desktop|SNOWDESTOP|SNOW DESKTOP/.test(serialized)){
   input=JSON.parse(serialized.replace(/SnowDestop|Snow Desktop/g,'SnowDesktop').replace(/SNOWDESTOP|SNOW DESKTOP/g,'SNOWDESKTOP'));
 }
 const c={schemaVersion:2,title:text(input.title,100,'Website-Titel',true),heading:text(input.heading,500,'Begrüßung'),intro:text(input.intro,1000,'Beschreibung'),accent:color(input.accent),palette:{},showEditor:bool(input.showEditor),appearance:{},identity:{},seo:{},clock:{},locale:{},homePage:'',footerLinks:[],media:[],tabs:[],translations:{}};
 c.designRules=normalizeDesign(input.designRules);
 const news=input.news??{};if(!obj(news))fail('Ungültige News-Einstellungen.');
 c.news={bannerEnabled:bool(news.bannerEnabled??true),roomEnabled:bool(news.roomEnabled??true),sources:[]};
 const sources=news.sources??APPLE_NEWS_SOURCES.map(s=>({...s,enabled:true,banner:true,newsroom:true}));
 if(!Array.isArray(sources)||sources.length>10)fail('Bis zu zehn Newsquellen sind möglich.');
 const sourceIds=new Set();
 c.news.sources=sources.map(s=>{if(!obj(s)||typeof s.id!=='string'||!/^[a-z0-9][a-z0-9-]{0,49}$/.test(s.id)||sourceIds.has(s.id))fail('Ungültige Newsquellen-Kennung.');sourceIds.add(s.id);const url=text(s.url,2048,'Quellen-Webseite',true),feed=text(s.feed??'',2048,'RSS-Adresse');if(!safeNewsURL(url)||(feed&&!safeNewsURL(feed)))fail('Newsquellen benötigen eine öffentliche HTTPS-Adresse ohne Zugangsdaten.');return {id:s.id,name:text(s.name,80,'Quellenname',true),url,feed,color:color(s.color??'#5279aa'),enabled:bool(s.enabled??true),banner:bool(s.banner??true),newsroom:bool(s.newsroom??true)}});
 for(const [key,v]of Object.entries(PALETTE))c.palette[key]=color(input.palette?.[key]??v);
 const a={...APPEARANCE,...input.appearance};
 if(a.motionRevision!==1){a.stars=true;a.animateStars=true;a.backgroundFit='cover';}
 c.appearance.motionRevision=1;
 c.appearance.theme=choice(a.theme??'classic',['classic','modern'],'Website-Design');
 for(const key of ['dockLabels','dockHover','firstIconClassic','showHero','showDock','showToolbar','showFooter','showHint','showControls','draggable','stars','animateStars'])c.appearance[key]=bool(a[key]);
 for(const [k,min,max]of [['fontSize',10,30],['lineHeight',1,3],['headingSize',16,54],['windowWidth',400,1500],['windowRadius',0,32],['padding',8,80],['contentHeight',150,800],['dockSize',32,86],['dockGap',4,32],['starCount',0,800],['starOpacity',0,100]])c.appearance[k]=num(a[k],min,max,k);
 c.appearance.font=choice(a.font,['classic','system','serif','mono'],'Schrift');c.appearance.background=choice(a.background,['original','solid','gradient','image'],'Hintergrund');c.appearance.backgroundColor=color(a.backgroundColor);c.appearance.gradientEnd=color(a.gradientEnd);c.appearance.backgroundImage=image(a.backgroundImage);c.appearance.backgroundFit=choice(a.backgroundFit,['cover','contain'],'Bildanpassung');
 const ident={...DEFAULT_CONFIG.identity,...input.identity};for(const [k,v]of Object.entries(ident))if(Object.hasOwn(DEFAULT_CONFIG.identity,k))c.identity[k]=text(v,k==='symbol'?12:500,'Beschriftung');
 c.seo.description=text(input.seo?.description??DEFAULT_CONFIG.seo.description,320,'Suchmaschinen-Beschreibung');c.seo.indexable=bool(input.seo?.indexable??true);
 const clock={...DEFAULT_CONFIG.clock,...input.clock};for(const k of ['show','seconds','hour12','date'])c.clock[k]=bool(clock[k]);c.clock.timeZone=text(clock.timeZone,80,'Zeitzone');try{if(clock.timeZone)new Intl.DateTimeFormat('en',{timeZone:clock.timeZone})}catch{fail('Die Zeitzone ist ungültig (z. B. Europe/Berlin).')}
 const loc={...DEFAULT_CONFIG.locale,...input.locale};if(!Array.isArray(loc.enabled)||!loc.enabled.length||loc.enabled.some(v=>!Object.hasOwn(LANGUAGES,v)))fail('Mindestens eine unterstützte Sprache aktivieren.');c.locale.catalogVersion=2;c.locale.enabled=[...new Set(loc.catalogVersion===2?loc.enabled:[...loc.enabled,'de','en','th','ja','ko'])];c.locale.default=choice(loc.default,['auto',...c.locale.enabled],'Startsprache');c.locale.fallback=choice(loc.fallback,c.locale.enabled,'Ersatzsprache');
 const legacy=input.schemaVersion!==2;
 if(!Array.isArray(input.tabs)||input.tabs.length>40)fail('Bis zu 40 Seiten sind möglich.');
 const ids=new Set(),blockIds=new Set();
 for(let item of input.tabs){
  if(!obj(item))fail('Ungültige Seite.');
  if(item.kind==='news')item={...item,kind:'links',body:item.body||'',links:item.links||[{title:'Apple Newsroom',url:'https://www.apple.com/de/newsroom/'}]};
  if(typeof item.id!=='string'||!/^[a-z][a-z0-9-]{0,39}$/.test(item.id)||ids.has(item.id))fail('Seiten benötigen eindeutige Kennungen.');ids.add(item.id);
  const tab={id:item.id,title:text(item.title,100,'Seitentitel',true),icon:text(item.icon,12,'Symbol',true),kind:choice(item.kind,['text','links','blocks','html'],'Seitentyp'),body:text(item.body,60000,'Seiteninhalt'),enabled:bool(item.enabled??true),showTitle:bool(item.showTitle??true),align:choice(item.align??'left',['left','center','right'],'Ausrichtung'),columns:num(item.columns??1,1,3,'Spalten'),gap:num(item.gap??16,0,60,'Block-Abstand'),frameHeight:num(item.frameHeight??360,150,1200,'Funktionshöhe'),blocks:[]};
  if(legacy&&tab.id==='home')tab.body=tab.body.replace(' — mit Neuigkeiten aus der Apple-Welt und Platz für neue Ideen.',' und Platz für neue Ideen.');
  if(tab.kind==='html')tab.body=appleNewsroom(tab.body,c.news);
  if(tab.id==='about'&&tab.kind==='html')tab.body=tab.body.replace(/(?:<!-- MARK: Leon Heß[^]*?-->\s*)?<section\b[^>]*id=["']leon-hess-profile["'][^>]*>[^]*?<\/section>\s*/g,'');

  tab.image=image(item.image??'');tab.imageAlt=text(item.imageAlt??'',500,'Bildbeschreibung');
  if(item.color)tab.color=color(item.color);
  if(item.kind==='links'){if(!Array.isArray(item.links)||item.links.length>60)fail('Bis zu 60 Links pro Seite möglich.');tab.links=item.links.map(l=>normalizeLink(l));}
  if(item.kind==='blocks'){
   if(!Array.isArray(item.blocks)||item.blocks.length>60)fail('Bis zu 60 Bausteine pro Seite möglich.');
   tab.blocks=item.blocks.map(b=>{if(!obj(b)||typeof b.id!=='string'||!/^[a-z][a-z0-9-]{0,49}$/.test(b.id)||blockIds.has(b.id))fail('Ungültige Baustein-Kennung.');blockIds.add(b.id);
    const x={id:b.id,type:choice(b.type,['heading','text','image','button','list','callout','divider','spacer','details'],'Baustein'),title:text(b.title??'',300,'Baustein-Titel'),text:text(b.text??'',20000,'Baustein-Text'),url:text(b.url??'',2048,'Link'),src:image(b.src??''),alt:text(b.alt??'',500,'Bildbeschreibung'),caption:text(b.caption??'',500,'Bildunterschrift'),align:choice(b.align??'left',['left','center','right'],'Ausrichtung'),level:choice(b.level??'h3',['h2','h3','h4'],'Überschrift'),width:num(b.width??100,10,100,'Bildbreite'),height:num(b.height??24,4,200,'Abstand'),tone:choice(b.tone??'neutral',['neutral','info','success','warning'],'Hinweisfarbe'),wide:bool(b.wide??false),newTab:bool(b.newTab??true),enabled:bool(b.enabled??true)};
    if(x.url&&!safeLink(x.url))fail('Ungültiger Baustein-Link.');return x;
   });
  }
  c.tabs.push(tab);
 }
 if(!c.tabs.length)c.tabs=[{...structuredClone(DEFAULT_CONFIG.tabs[0]),enabled:true,showTitle:true,align:'left',columns:1,gap:16,frameHeight:360,blocks:[]}];
 if(!c.tabs.some(t=>t.enabled))fail('Mindestens eine Seite muss sichtbar bleiben.');
 if(!c.appearance.showDock&&!c.appearance.showToolbar)fail('Dock oder Seitennavigation muss sichtbar bleiben.');
 if(!c.tabs.some(t=>t.id==='community'))c.tabs.push({id:'community',title:'Community',icon:'◌',kind:'html',body:'',enabled:true,showTitle:false,align:'left',columns:1,gap:16,frameHeight:700,blocks:[],image:'',imageAlt:''});
 c.homePage=c.tabs.some(t=>t.id===input.homePage&&t.enabled)?input.homePage:c.tabs.find(t=>t.enabled).id;
 function normalizeLink(l){if(!obj(l)||!safeLink(l.url))fail('Bitte einen vollständigen http(s)-Link oder #seitenkennung eingeben.');return {title:text(l.title,200,'Linktext',true),url:l.url,newTab:bool(l.newTab??true)}}
 if(input.footerLinks!==undefined&&!Array.isArray(input.footerLinks))fail('Ungültige Fußzeilen-Links.');c.footerLinks=(input.footerLinks||[]).slice(0,12).map(normalizeLink);
 if(input.media!==undefined&&!Array.isArray(input.media))fail('Ungültige Medien.');if(input.media?.length>8)fail('Bis zu 8 hochgeladene Bilder möglich.');const mediaIds=new Set();
 c.media=(input.media||[]).map(m=>{if(!obj(m)||typeof m.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(m.id)||mediaIds.has(m.id))fail('Ungültige Medien-Kennung.');mediaIds.add(m.id);if(typeof m.data!=='string'||m.data.length>190000||!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(m.data))fail('Nur optimierte PNG-, JPEG- und WebP-Bilder bis 140 KB sind erlaubt.');return{id:m.id,name:text(m.name,150,'Bildname'),data:m.data}});
 for(const ref of [c.appearance.backgroundImage,...c.tabs.map(t=>t.image),...c.tabs.flatMap(t=>t.blocks.map(b=>b.src))])if(ref.startsWith('media:')&&!mediaIds.has(ref.slice(6)))fail('Ein verwendetes Bild fehlt in den Medien.');
 if(!obj(input.translations))fail('Ungültige Übersetzungen.');
 const allowed=new Set(['heading','intro','banner.text','identity.eyebrow','identity.menuHome','identity.footerText','identity.footerNote','identity.hint',...c.tabs.flatMap(t=>[t.id+'.title',t.id+'.body',...(t.links||[]).map((_,i)=>t.id+'.link.'+i),...t.blocks.flatMap(b=>['title','text','alt','caption'].map(k=>b.id+'.'+k))]),...c.footerLinks.map((_,i)=>'footer.link.'+i)]);
 for(const [language,values]of Object.entries(input.translations)){if(!Object.hasOwn(LANGUAGES,language)||!obj(values))fail('Ungültige Übersetzungssprache.');c.translations[language]={};for(const [key,v]of Object.entries(values)){if(!allowed.has(key)||c.tabs.some(t=>t.kind==='html'&&key===t.id+'.body'))continue;c.translations[language][key]=text(v,30000,'Übersetzung');}}
 const code=input.code||{enabled:false,files:[]};c.code={enabled:bool(code.enabled??false),files:[]};
 if(!Array.isArray(code.files)||code.files.length>40)fail('Bis zu 40 Projektdateien sind möglich.');const paths=new Set();let codeSize=0;
 for(const file of code.files){if(!obj(file)||typeof file.path!=='string'||!/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(html|css|js|ts|json)$/.test(file.path)||file.path.length>120||paths.has(file.path))fail('Ungültiger oder doppelter Dateipfad.');paths.add(file.path);const content=text(file.content,300000,'Quellcode');codeSize+=content.length;c.code.files.push({path:file.path,content})}
 if(codeSize>650000)fail('Projektdateien müssen zusammen unter 650 KB bleiben.');if(c.code.enabled&&!paths.has('index.html'))fail('Die Code-Webseite benötigt index.html.');
 const ipod=input.ipod||{enabled:false,files:[]};c.ipod={enabled:bool(ipod.enabled??false),files:[]};
 if(!Array.isArray(ipod.files)||ipod.files.length>40)fail('Bis zu 40 Projektdateien sind möglich.');const ipodPaths=new Set();let ipodSize=0;
 for(const file of ipod.files){if(!obj(file)||typeof file.path!=='string'||!/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(html|css|js|ts|json)$/.test(file.path)||file.path.length>120||ipodPaths.has(file.path))fail('Ungültiger oder doppelter Dateipfad.');ipodPaths.add(file.path);const content=text(file.content,300000,'Quellcode');ipodSize+=content.length;c.ipod.files.push({path:file.path,content})}
 if(ipodSize>650000)fail('Projektdateien müssen zusammen unter 650 KB bleiben.');if(c.ipod.enabled&&!ipodPaths.has('index.html'))fail('Der iPod benötigt index.html.');
 c.ipodBehavior={enabled:bool(input.ipodBehavior?.enabled??false),code:text(input.ipodBehavior?.code??'',60000,'iPod-Funktionscode')};
 c.accountHTML=text(input.accountHTML??'',24000,'HTML für Anmeldung und Registrierung');
 const banner={...DEFAULT_CONFIG.banner,...input.banner};c.banner={enabled:bool(banner.enabled),text:text(banner.text,600,'Banner-Text'),url:text(banner.url,2048,'Banner-Link'),tone:choice(banner.tone,['info','success','warning'],'Banner-Farbe'),dismissible:bool(banner.dismissible),start:text(banner.start,30,'Banner-Start'),end:text(banner.end,30,'Banner-Ende')};
 if(c.banner.url&&!safeLink(c.banner.url))fail('Ungültiger Banner-Link.');for(const k of ['start','end'])if(c.banner[k]&&!Number.isFinite(Date.parse(c.banner[k])))fail('Ungültiger Banner-Zeitpunkt.');if(c.banner.start&&c.banner.end&&Date.parse(c.banner.end)<=Date.parse(c.banner.start))fail('Banner-Ende muss nach dem Start liegen.');
 if(new TextEncoder().encode(JSON.stringify(c)).length>1500000)fail('Die Inhalte sind zu groß. Bitte insgesamt unter 1,5 MB bleiben.');
 return c;
}
export function publicConfig(c){
 const tabs=c.tabs.filter(t=>t.enabled).map(t=>({...t,blocks:t.blocks.filter(b=>b.enabled)}));
 const hidden=c.tabs.flatMap(t=>[...(!t.enabled?[t.id]:[]),...t.blocks.filter(b=>!t.enabled||!b.enabled).map(b=>b.id)]);
 const translations=Object.fromEntries(Object.entries(c.translations).map(([lang,values])=>[lang,Object.fromEntries(Object.entries(values).filter(([key])=>!hidden.some(id=>key.startsWith(id+'.'))))]));
 const refs=new Set([c.appearance.backgroundImage,...tabs.map(t=>t.image),...tabs.flatMap(t=>t.blocks.map(b=>b.src)),...tabs.filter(t=>t.kind==='html').flatMap(t=>[...t.body.matchAll(/media:[a-z0-9-]+/g)].map(m=>m[0])),...(c.code.enabled?c.code.files.flatMap(f=>[...f.content.matchAll(/media:[a-z0-9-]+/g)].map(m=>m[0])):[])]);
 const {accountHTML,ipodBehavior,...visible}=c;
 return {...visible,ipod:{enabled:c.ipod.enabled,files:[]},code:{enabled:c.code.enabled,files:[]},tabs,translations,media:c.media.filter(m=>refs.has('media:'+m.id))};
}
