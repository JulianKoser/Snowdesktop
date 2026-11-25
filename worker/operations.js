import {stylePage} from '../web/design-rules.js';
import {behaviorProject} from './ipod-behavior.js';
import {renderAccountHTML} from './account-html.js';
import {nextRevision} from '../portable/replica-revision.js';
import {themedHTML} from './theme.js';
import {normalizeConfig,publicConfig,DEFAULT_CONFIG} from '../web/model.js';
import {compileProject,codePolicy,diagnosticsBridge} from './code-project.js';
import {zipSync,strToU8} from 'fflate';
import {prepareStreamBackup,streamZip} from '../portable/stream-backup.js';
// MARK: Operational state is separate from content restores and imports.
const now=()=>new Date().toISOString();
const initial={task:{enabled:true,deleted:false,intervalHours:4,autoRollback:true,automaticProtection:true},maintenance:{enabled:false,scope:'all',reason:'',automatic:false},lastRun:null,lastScheduledRun:null};
export async function operations(env){const row=await env.DB.prepare('SELECT * FROM site_operations WHERE id = 1').first();return row?{...JSON.parse(row.document),revision:row.revision}:{...structuredClone(initial),revision:0}}
async function putOperations(env,state,expected){const result=await env.DB.prepare('INSERT INTO site_operations (id,document,revision) SELECT 1,?,? WHERE COALESCE((SELECT revision FROM site_operations WHERE id = 1),0) = ? ON CONFLICT(id) DO UPDATE SET document=excluded.document,revision=excluded.revision').bind(JSON.stringify({...state,revision:undefined}),expected+1,expected).run();if(!result.meta.changes)throw Object.assign(Error('Betriebseinstellungen wurden parallel geändert. Bitte neu laden.'),{status:409})}
export async function audit(env,actor,action,detail){await env.DB.prepare('INSERT INTO site_audit (created_at,actor,action,detail) VALUES (?,?,?,?)').bind(now(),actor||'system',action,JSON.stringify(detail).slice(0,40000)).run();await env.DB.prepare('DELETE FROM site_audit WHERE id NOT IN (SELECT id FROM site_audit ORDER BY id DESC LIMIT 500)').run()}
export async function backup(env,data,reason){const doc=typeof data.config==='string'?data.config:JSON.stringify(data.config);await env.DB.prepare('INSERT INTO site_backups (created_at,revision,reason,document) VALUES (?,?,?,?)').bind(now(),data.revision,reason,doc).run();await env.DB.prepare('DELETE FROM site_backups WHERE id NOT IN (SELECT id FROM site_backups ORDER BY id DESC LIMIT 50)').run()}
export function validateCode(config){renderAccountHTML(config.accountHTML);if(config.ipodBehavior?.enabled)compileProject(behaviorProject(config),{});if(config.code.enabled)compileProject(config.code,publicConfig(config));return {ok:true,files:config.code.files.length,checks:['Schema, Links und Medien','Projektdateien und lokale Importe','JavaScript/TypeScript- und CSS-Syntax'],limits:['TypeScript wird transpiliert; keine vollständige Typprüfung.','Laufzeitverhalten und externe APIs müssen in der Vorschau geprüft werden.']}}
const extSecurity={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{...extSecurity,'Content-Type':'application/json; charset=utf-8'}});
function error(message,status=400){throw Object.assign(Error(message),{status})}
export async function protectedPublic(req,env,permissions){
 const u=new URL(req.url),p=u.pathname;if(!['/','/index.html','/api/content','/code-site'].includes(p)&&!p.startsWith('/functions/'))return null;const s=await operations(env);
 if(!s.maintenance.enabled||permissions.canEdit&&u.searchParams.has('preview'))return null;
 if(s.maintenance.scope==='functions'&&!p.startsWith('/functions/')&&p!=='/code-site')return null;
 if(!['/','/index.html','/api/content','/code-site'].includes(p)&&!p.startsWith('/functions/'))return null;
 if(p==='/api/content')return json({error:'Vorübergehende Wartung.'},503);
 return new Response('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SnowDesktop · Wartung</title><style>body{font:18px system-ui;background:#182137;color:#eef3ff;display:grid;place-content:center;min-height:90vh;padding:30px}main{max-width:580px}p{line-height:1.7}</style><main><h1>Wir sind gleich wieder da.</h1><p>Dieser Bereich wird gerade gewartet. Bitte versuche es später erneut.</p></main></html>',{status:503,headers:{...extSecurity,'Content-Type':'text/html; charset=utf-8','Retry-After':'300','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'self'"}});
}
export async function healthChecks(env,handler,origin){
 const checks=[];const check=async(name,fn)=>{const start=performance.now();try{const detail=await fn();checks.push({name,ok:true,ms:Math.round(performance.now()-start),detail})}catch(e){checks.push({name,ok:false,ms:Math.round(performance.now()-start),detail:e.message.slice(0,600)})}};
 await check('Datenbank',async()=>{await env.DB.prepare('SELECT COUNT(*) AS count FROM site_versions').first();return 'Lesen erreichbar'});
 await check('Öffentlicher Inhalt & Code',async()=>{const row=await env.DB.prepare("SELECT * FROM site_versions WHERE kind = 'publish' ORDER BY revision DESC LIMIT 1").first();const c=normalizeConfig(row?JSON.parse(row.document):DEFAULT_CONFIG);validateCode(c);return c.tabs.length+' Seiten geprüft'});
 for(const path of ['/api/editor','/api/editor/team','/api/editor/operations','/api/editor/passkeys','/api/editor/connection','/api/editor/auth-domains','/editor.js','/api/editor/export.zip']){
  await check('Anonymer Zugriff '+path,async()=>{const r=await handler.fetch(new Request(origin+path),env,{internalCheck:true});if(r.status!==403)throw Error('Erwartet 403, erhalten '+r.status);return 'Zugriff gesperrt'});
 }
 await check('Anonyme Kontodaten',async()=>{const r=await handler.fetch(new Request(origin+'/api/auth/account'),env,{internalCheck:true});const data=await r.json();if(r.status!==200||data.user||data.owner||data.platformSignedIn)throw Error('Anonyme Kontodaten unerwartet');return 'Keine Kontodaten ohne Anmeldung'});
 await check('Sicherheitsheader',async()=>{const r=await handler.fetch(new Request(origin+'/api/content'),env,{internalCheck:true});if(!r.headers.get('Content-Security-Policy')||r.headers.get('X-Content-Type-Options')!=='nosniff')throw Error('Sicherheitsheader fehlen');return 'CSP und MIME-Schutz gesetzt'});
 return checks;
}
export async function runMaintenance(env,handler,origin,{scheduled=false,actor='system'}={}){
 let state=await operations(env);
 if(scheduled&&(state.task.deleted||!state.task.enabled))return {skipped:true,reason:'Aufgabe pausiert oder gelöscht'};
 if(scheduled&&state.lastScheduledRun&&Date.now()-Date.parse(state.lastScheduledRun)<state.task.intervalHours*3600000-60000)return {skipped:true,reason:'Intervall noch nicht erreicht'};
 const token=crypto.randomUUID(),started=Date.now();
 const lock=await env.DB.prepare("INSERT INTO site_locks (name,token,expires_at) VALUES ('maintenance',?,?) ON CONFLICT(name) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at WHERE site_locks.expires_at < ?").bind(token,started+300000,started).run();
 if(!lock.meta.changes)return {skipped:true,reason:'Eine Prüfung läuft bereits'};
 try{
  const before=await healthChecks(env,handler,origin),actions=[];
  const content=before.find(c=>c.name==='Öffentlicher Inhalt & Code');
  const securityFailed=before.some(c=>c.name.startsWith('Anonymer Zugriff')&&!c.ok);
  if((securityFailed||content&&!content.ok)&&state.task.automaticProtection){
   state=await operations(env);const expected=state.revision;
   if(!state.maintenance.enabled){state.maintenance={enabled:true,scope:'all',reason:securityFailed?'Zugriffsschutz fehlgeschlagen':'Veröffentlichter Inhalt ungültig',automatic:true};await putOperations(env,state,expected);actions.push('Wartungsmodus zur Absicherung aktiviert')}
  }
  // Only a verifiable, immutable earlier content revision may be restored automatically.
  if(content&&!content.ok&&state.task.autoRollback&&!securityFailed){
   const {results}=await env.DB.prepare("SELECT * FROM site_versions WHERE kind = 'publish' ORDER BY revision DESC LIMIT 30").all();
   const current=results[0];const max=(await env.DB.prepare('SELECT COALESCE(MAX(revision),0) AS n FROM site_versions').first()).n;
   const {results:savedBackups}=await env.DB.prepare('SELECT revision,document FROM site_backups ORDER BY id DESC LIMIT 50').all();
   for(const candidate of [...results.slice(1),...savedBackups]){
    let c;try{c=normalizeConfig(JSON.parse(candidate.document));validateCode(c)}catch{continue}
    await backup(env,{revision:current.revision,config:current.document},'Vor automatischer Wiederherstellung');
    const result=await env.DB.prepare("INSERT INTO site_versions (revision,kind,document,created_at,author_id) SELECT ?,'publish',?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM site_versions) = ?").bind(nextRevision(env,max),JSON.stringify(c),now(),'maintenance',max).run();
    if(result.meta.changes)actions.push('Veröffentlichung auf geprüften Inhalt #'+candidate.revision+' zurückgesetzt; bisherige Entwürfe bleiben im Verlauf.');
    else actions.push('Wiederherstellung wegen paralleler Bearbeitung abgebrochen');
    break;
   }
  }
  const checks=actions.length?await healthChecks(env,handler,origin):before;
  const passed=checks.every(c=>c.ok);state=await operations(env);const expected=state.revision;
  if(passed&&state.maintenance.enabled&&state.maintenance.automatic){state.maintenance={...initial.maintenance};actions.push('Automatischen Wartungsmodus nach erfolgreichen Prüfungen beendet')}
  const result={at:now(),ok:passed,scheduled,ms:Date.now()-started,checks,actions,limitations:['Backend- und Inhaltsprüfungen; kein vollständiger Penetrationstest.','Browserabläufe und externe Dienste benötigen zusätzliche Tests.','Quellcode-Patches benötigen den angeschlossenen Entwicklungsdienst oder einen externen Build.']};
  state.lastRun={at:result.at,ok:passed,scheduled};if(scheduled)state.lastScheduledRun=result.at;
  await putOperations(env,state,expected);await audit(env,actor,'maintenance.run',result);
  return result;
 }finally{await env.DB.prepare("DELETE FROM site_locks WHERE name='maintenance' AND token = ?").bind(token).run()}
}
export function sourceSeed(){
 let app=ASSETS['/app.js'].replace("from '/model.js'","from './model.js'").replace("from '/localization.js'","from './localization.js'");
 app=app.replace(/async function api\(url\)\{.*?return r\.json\(\)\}/,"async function api(url){return url==='/api/session'?{canEdit:false}:{config:window.SNOW_CONFIG}}");
 app=app.replace(/f\.src='\/functions\/'[\s\S]*?;p\.append\(f\)/,"f.srcdoc=tab.body;p.append(f)");
 const page=ASSETS['/index.html'].replace('src="/app.js"','src="./app.js"');
 return [{path:'index.html',content:page},{path:'app.js',content:app},{path:'model.js',content:ASSETS['/model.js']},{path:'design-rules.js',content:ASSETS['/design-rules.js']},{path:'dock.js',content:ASSETS['/dock.js']},...['sync.js','failover.js','appearance.js','localization.js','language-choice.js','translations-core.js','translations-about.js','translations-ui.js'].map(path=>({path,content:ASSETS['/'+path]}))];
}
export async function codeResponse(req,env,permissions,latest,version){
 const url=new URL(req.url),draft=url.searchParams.has('preview');
 if(draft&&!permissions.canEdit)return json({error:'Zugriff verweigert.'},403);
 const data=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);
 if(!data||(!data.config.code.enabled&&!(draft&&url.searchParams.get('force')==='1')))return new Response('Code-Webseite ist nicht aktiv.',{status:404});
 const source=compileProject(data.config.code,publicConfig({...data.config,code:{...data.config.code,enabled:true}}),{diagnostics:draft});
 const styled=stylePage(themedHTML(source,data.config.appearance.theme),data.config,'project');
 const inspected=draft&&url.searchParams.get('inspect')==='1'?styled.replace('</body>',()=>'<script>'+ASSETS['/design-picker.js']+'</script></body>'):styled;
 return new Response(inspected,{headers:{...extSecurity,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':codePolicy}});
}
export async function operationsRoute(req,env,permissions,ctx){
 const url=new URL(req.url),path=url.pathname,{latest,version,handler,readBody,requireFresh}=ctx;
 if(path==='/api/health')return req.method==='GET'?json({ok:true,release:BUILD_INFO.release}):json({error:'Methode nicht erlaubt'},405);
 if(path==='/code-site')return req.method==='GET'?codeResponse(req,env,permissions,latest,version):json({error:'Methode nicht erlaubt'},405);
 if(path==='/mcp')return mcp(req,env,permissions,ctx);
 const paths=['/api/editor/ipod-seed','/api/editor/ipod-check','/api/editor/replication','/api/editor/operations','/api/editor/operations/task','/api/editor/operations/maintenance','/api/editor/operations/run','/api/editor/backups','/api/editor/backups/restore','/api/editor/audit','/api/editor/source-seed','/api/editor/code-check','/api/editor/export.zip','/api/editor/static.zip','/api/editor/history.ndjson','/api/editor/updates'];
 if(!paths.includes(path))return null;
 if(!permissions.canEdit)return json({error:'Zugriff verweigert.'},403);
 const ownerOnly=!['/api/editor/ipod-seed','/api/editor/ipod-check','/api/editor/source-seed','/api/editor/code-check'].includes(path);
 if(ownerOnly&&!permissions.owner)return json({error:'Nur der Eigentümer verwaltet Betrieb, Backups und Quellcode-Export.'},403);
 const actor=req.headers.get('oai-authenticated-user-id');
 if(req.method==='GET'){
  if(path==='/api/editor/ipod-seed')return json({files:[{path:'index.html',content:ASSETS['/ipod.html'].replaceAll('/ipod.css','./ipod.css').replaceAll('/ipod.js','./ipod.js')},{path:'ipod.css',content:ASSETS['/ipod.css']},{path:'ipod.js',content:ASSETS['/ipod.js']}]});
  if(path==='/api/editor/replication'){const pending=await env.DB.prepare('SELECT COUNT(*) AS n FROM snow_sync_outbox').first();const conflicts=await env.DB.prepare('SELECT COUNT(*) AS n FROM snow_sync_conflicts').first();const bootstrap=env.AUTH_MODE==='passkey-only'?{phase:'verified',copied:0}:await env.DB.prepare('SELECT phase,copied FROM snow_sync_bootstrap WHERE id=1').first();return json({stage:env.SNOW_REPLICATION_BOOTSTRAP==='1'?(bootstrap?.phase||'copying'):'recording',transportEnabled:['outbound','bidirectional'].includes(env.SNOW_REPLICATION_MODE),bidirectionalEnabled:env.SNOW_REPLICATION_MODE==='bidirectional',pendingChanges:pending.n,conflicts:conflicts.n,copied:bootstrap?.copied||0,message:env.SNOW_REPLICATION_MODE==='bidirectional'?'Beide Datenbanken arbeiten unabhängig. Änderungen werden nach Zugriffen und bei sichtbarer Seite alle acht Sekunden abgeglichen. Ausfälle verzögern den Abgleich; Konflikte bleiben zur Prüfung erhalten.':env.SNOW_REPLICATION_MODE==='outbound'?'Neue Work-Änderungen werden nach lokalen Zugriffen automatisch an Neon übertragen. Bei Ausfällen bleiben sie lokal vorgemerkt. Die Rückrichtung ist noch nicht aktiviert.':env.SNOW_REPLICATION_BOOTSTRAP==='1'?'Der geschützte Erstabgleich ist freigeschaltet. '+(bootstrap?.copied||0)+' Datensätze übertragen. Die dauerhafte beidseitige Synchronisierung ist noch nicht aktiviert.':'Änderungen werden lokal vorgemerkt. Die dauerhafte beidseitige Synchronisierung ist noch nicht aktiviert.'})}
  if(path==='/api/editor/source-seed')return json({files:sourceSeed()});
  if(path==='/api/editor/operations'){const s=await operations(env);return json({...s,runtime:env.AUTH_MODE==='cloudflare-access'?'external-cloudflare':'chatgpt-sites',scheduler:env.SNOW_SCHEDULER==='cloudflare'?'Cloudflare Cron konfiguriert':s.lastScheduledRun?'Externer Aufruf zuletzt bestätigt':'Kein Hintergrunddienst bestätigt',build:BUILD_INFO})}
  if(path==='/api/editor/audit'){const {results}=await env.DB.prepare('SELECT id,created_at,action,detail FROM site_audit ORDER BY id DESC LIMIT 100').all();return json({events:results.map(x=>({...x,detail:JSON.parse(x.detail)}))})}
  if(path==='/api/editor/backups'){const {results}=await env.DB.prepare('SELECT id,created_at,revision,reason FROM site_backups ORDER BY id DESC LIMIT 50').all();return json({backups:results})}
  if(path==='/api/editor/updates')return json({build:BUILD_INFO,components:COMPONENTS,policy:'Sicherheitskorrekturen nur nach Backup und erfolgreichen Tests. Keine pauschalen Versionssprünge. Servercode benötigt einen Build und eine neue Bereitstellung.',audit:BUILD_AUDIT});
  if(path==='/api/editor/static.zip'){
   const published=await latest(env,true),config=publicConfig(published.config);config.showEditor=false;
   for(const tab of config.tabs)if(tab.kind==='html')tab.body=tab.body.replace(/(<img\\b[^>]*\\bsrc=)([\"'])(media:[a-z0-9-]+)\\2/gi,(match,start,quote,ref)=>{const m=config.media.find(m=>'media:'+m.id===ref);return m?start+quote+m.data+quote:match});
   let files;if(published.config.code.enabled)files={'index.html':strToU8(compileProject(published.config.code,config))};
   else{files=Object.fromEntries(sourceSeed().map(f=>[f.path,strToU8(f.path==='index.html'?f.content.replace('<script type=\"module\"','<script src=\"./snapshot.js\"></script><script type=\"module\"'):f.content)]));files['snapshot.js']=strToU8('window.SNOW_CONFIG='+JSON.stringify(config).replace(/</g,'\\u003c')+';');}
   files['favicon.svg']=strToU8(ASSETS['/favicon.svg']);
   files['vercel.json']=strToU8(JSON.stringify({version:2,cleanUrls:true}));
   files['README.txt']=strToU8('SnowDesktop: veröffentlichte statische Website vom '+now()+'. Keine Anmeldung, Datenbank, Automatik oder Online-Editor enthalten. Auf einem statischen HTTPS-Host ausliefern. Alle Inhalte sind öffentlich; keine privaten Entwürfe oder Teamdaten enthalten. Für Änderungen den vollständigen Quellcodeexport verwenden. Externe Bild-/Linkanbieter bleiben externe Abhängigkeiten.');
   return new Response(zipSync(files,{level:6}),{headers:{...extSecurity,'Content-Type':'application/zip','Content-Disposition':'attachment; filename=\"snowdesktop-statische-webseite.zip\"'}});
  }
  if(path==='/api/editor/export.zip'){
   await requireFresh(req,env);
   const snapshot=await prepareStreamBackup(env.DB);
   const draft=await latest(env),published=await latest(env,true),ops=await operations(env);
   const {results:team}=await env.DB.prepare('SELECT email,role,active FROM site_team').all();
   const files=Object.fromEntries(Object.entries(SOURCE_FILES).map(([name,text])=>[name,strToU8(text)]));
   for(const [asset,encoded]of Object.entries(BINARY_ASSETS))files['web'+asset]=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   files['backup/draft.json']=strToU8(JSON.stringify(draft,null,2));files['backup/published.json']=strToU8(JSON.stringify(published,null,2));files['backup/team.json']=strToU8(JSON.stringify(team,null,2));files['backup/operations.json']=strToU8(JSON.stringify(ops,null,2));
   const authUsers=(await env.DB.prepare('SELECT * FROM auth_users').all()).results;const authCredentials=(await env.DB.prepare('SELECT * FROM auth_credentials').all()).results;const appConnection=await env.DB.prepare('SELECT * FROM app_connection WHERE id=1').first();files['backup/passkeys.json']=strToU8(JSON.stringify({users:authUsers,credentials:authCredentials,connection:appConnection,policy:await env.DB.prepare('SELECT primary_origin FROM auth_policy WHERE id=1').first(),domains:(await env.DB.prepare('SELECT origin,verified_at,created_by FROM auth_domains WHERE verified_at IS NOT NULL').all()).results,note:'Nur öffentliche Passkey-Schlüssel. Sitzungen und Challenges sind ausgeschlossen. Passkeys bleiben an ihre ursprüngliche Domain gebunden; kein automatischer Restore.'},null,2));
   files['backup/manifest.json']=strToU8(JSON.stringify({format:'snowdestop-portable-v2',createdAt:now(),release:BUILD_INFO.release,contains:'Quellcode sowie aktuelle Daten in backup/data.json (aktive Tabellen atomar, große Historien begrenzt gestreamt; vor Migration Schreibpause und Validierung erforderlich): Inhalte, Medien, Versionsverlauf, Community, Rollen, Konten und öffentliche Passkey-Schlüssel.',history:'Versionsverlauf zusätzlich separat als history.ndjson verfügbar.',credentials:'Keine Sitzungen, Challenges, Domain-Bestätigungstoken oder Datenbankzugänge. Zielhosting sicher einrichten.'},null,2));
   const zipped=streamZip(files,snapshot.data);
   await audit(env,actor,'backup.export',{draft: draft.revision,published:published.revision});
   return new Response(zipped,{headers:{...extSecurity,'Content-Type':'application/zip','Content-Disposition':'attachment; filename="snowdesktop-vollbackup.zip"'}});
  }
  if(path==='/api/editor/history.ndjson'){
   // Keyset pagination streams every immutable version without loading the whole database.
   const max=(await env.DB.prepare('SELECT COALESCE(MAX(revision),0) AS n FROM site_versions').first()).n;
   let after=0;return new Response(new ReadableStream({async pull(controller){try{const {results}=await env.DB.prepare('SELECT * FROM site_versions WHERE revision > ? AND revision <= ? ORDER BY revision ASC LIMIT 1').bind(after,max).all();if(!results.length){controller.close();return}const row=results[0];after=row.revision;controller.enqueue(strToU8(JSON.stringify({revision:row.revision,kind:row.kind,config:JSON.parse(row.document),createdAt:row.created_at})+'\n'))}catch(e){controller.error(e)}}}),{headers:{...extSecurity,'Content-Type':'application/x-ndjson','Content-Disposition':'attachment; filename="snowdesktop-history.ndjson"'}});
  }
  return json({error:'Methode nicht erlaubt'},405);
 }
 if(req.method!=='POST')return json({error:'Methode nicht erlaubt'},405);
 if(req.headers.get('origin')!==url.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return json({error:'Ungültige Anfrage'},403);
 const body=await readBody(req);
 if(path==='/api/editor/ipod-check'){try{const config=normalizeConfig(body.config);compileProject(behaviorProject(config),{});return json({ok:true,checks:['iPod-Funktionscode geprüft','Geräteoberfläche bleibt geschützt'],limits:['Laufzeitverhalten in der Vorschau prüfen.']})}catch(e){return json({error:e.message},400)}}
 if(path==='/api/editor/code-check'){try{const config=normalizeConfig(body.config);return json(validateCode({...config,code:{...config.code,enabled:true}}))}catch(e){return json({error:e.message},400)}}
 if(path==='/api/editor/operations/run')return json(await runMaintenance(env,handler,url.origin,{actor}));
 if(path==='/api/editor/backups'){const current=await latest(env);await backup(env,current,'Manuelle Sicherung');await audit(env,actor,'backup.create',{revision:current.revision});return json({ok:true})}
 if(path==='/api/editor/backups/restore'){
  const row=await env.DB.prepare('SELECT * FROM site_backups WHERE id = ?').bind(Number(body.id)).first();if(!row)error('Sicherung nicht gefunden.',404);const config=normalizeConfig(JSON.parse(row.document)),current=await latest(env);if(body.revision!==current.revision)error('Inhalte wurden parallel bearbeitet. Bitte neu laden.',409);
  await backup(env,current,'Vor Wiederherstellung');const saved=await env.DB.prepare("INSERT INTO site_versions (revision,kind,document,created_at,author_id) SELECT ?,'draft',?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM site_versions) = ?").bind(nextRevision(env,current.revision),JSON.stringify(config),now(),actor,current.revision).run();if(!saved.meta.changes)error('Parallele Bearbeitung. Bitte neu laden.',409);await audit(env,actor,'backup.restore',{id:row.id});return json({ok:true,revision:nextRevision(env,current.revision)});
 }
 if(path==='/api/editor/operations/task'||path==='/api/editor/operations/maintenance'){
  const s=await operations(env);if(body.revision!==s.revision)error('Betriebseinstellungen geändert. Bitte neu laden.',409);
  if(path.endsWith('/task')){
   if(body.action==='delete')s.task={...s.task,enabled:false,deleted:true};
   else{if(typeof body.enabled!=='boolean'||![4,8,12,24].includes(body.intervalHours)||typeof body.autoRollback!=='boolean'||typeof body.automaticProtection!=='boolean')error('Ungültige Aufgabe.');
    s.task={enabled:body.enabled,deleted:false,intervalHours:body.intervalHours,autoRollback:body.autoRollback,automaticProtection:body.automaticProtection};}
  }else{
   if(typeof body.enabled!=='boolean'||!['all','functions'].includes(body.scope)||typeof body.reason!=='string'||body.reason.length>500)error('Ungültige Wartungseinstellung.');
   if(!body.enabled){const checks=await healthChecks(env,handler,url.origin);if(checks.some(c=>!c.ok))error('Prüfungen fehlgeschlagen. Schutz bleibt aktiv. Bitte zuerst den Fehler beheben.',409);}
   s.maintenance={enabled:body.enabled,scope:body.scope,reason:body.reason,automatic:false};
  }
  await putOperations(env,s,s.revision);await audit(env,actor,path.endsWith('/task')?'task.update':'maintenance.mode',path.endsWith('/task')?s.task:s.maintenance);return json({ok:true});
 }
 return json({error:'Nicht gefunden'},404);
}
async function mcp(req,env,permissions,ctx){
 if(req.method!=='POST')return json({error:'Methode nicht erlaubt'},405);
 if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return json({error:'Ungültige Anfrage'},403);
 const body=await ctx.readBody(req),id=body.id??null;
 const result=v=>json({jsonrpc:'2.0',id,result:v});
 if(body.method==='initialize')return result({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'SnowDesktop Maintenance',version:BUILD_INFO.release}});
 if(body.method==='notifications/initialized')return new Response(null,{status:202});
 if(body.method==='server/discover')return result({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
 if(body.method==='tools/list')return result({tools:[{name:'snow_maintenance_status',description:'Read the owner-only maintenance settings and last verified run for SnowDesktop.',inputSchema:{type:'object',properties:{},additionalProperties:false}},{name:'snow_run_maintenance',description:'Run authorized read-only backend/security checks, protect a broken publication, and restore only a verified previous content version when policy permits. Does not install source patches.',inputSchema:{type:'object',properties:{},additionalProperties:false}}]});
 if(body.method!=='tools/call')return json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
 if(!permissions.owner)return result({content:[{type:'text',text:'Owner authorization required.'}],isError:true});
 let data;if(body.params?.name==='snow_maintenance_status')data=await operations(env);
 else if(body.params?.name==='snow_run_maintenance')data=await runMaintenance(env,ctx.handler,new URL(req.url).origin,{scheduled:true,actor:'authenticated-owner-mcp'});
 else return result({content:[{type:'text',text:'Unknown tool'}],isError:true});
 return result({content:[{type:'text',text:JSON.stringify(data)}],isError:false});
}
