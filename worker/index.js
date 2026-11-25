import {deleteVisitorAccount} from './passkeys.js';
import {stylePage} from '../web/design-rules.js';
import {renderMuseum} from './museum-page.js';
import {collectionRoute} from './collection.js';
import {languageCookie} from '../web/language-choice.js';
import {behaviorWorker} from './ipod-behavior.js';
import {compileProject,codePolicy} from './code-project.js';
import {nextRevision} from '../portable/replica-revision.js';
import {groupedDB} from '../portable/replication-groups.js';
import {shouldScheduleSync,synchronize} from '../portable/replication-duplex.js';
import {scheduleOutbound} from '../portable/replication-outbound.js';
import {neonDB as replicationDatabase} from '../portable/neon-db.js';
import {replicationBootstrapRoute} from './replication-runtime.js';
import {renderAccountHTML} from './account-html.js';
import {accountSettingsRoute} from './account-settings.js';
import {sharedEnvironment} from '../portable/shared-database.js';
import {moderationAdminRoute} from './moderation.js';
import {authDomainRoute} from './auth-domains.js';
import {attachPasskeyIdentity,passkeyPermissions,passkeyRoute,requireFresh,cleanupAuth} from './passkeys.js';
import {connectionRoute} from './app-connection.js';
import {nativeRequest,nativeAccessRoute} from './native-access.js';
import {localizedHTML,localizationScript,selectedLanguage,visitorLocale} from './localization.js';
import {themedHTML} from './theme.js';
import {NEWSROOM_STYLE} from './newsroom-style.js';
import {LEON_PHOTO_BASE64} from './leon-photo.js';
import {forumRoute} from './forum.js';
import {newsRoute} from './news.js';
import {sourceRoute, restoreRoute} from './workspace.js';
import { DEFAULT_CONFIG, normalizeConfig, publicConfig } from '../web/model.js';
import {operationsRoute, protectedPublic, validateCode, backup, audit, runMaintenance, operations} from './operations.js';

// MARK: Platform identity, owner-only writes, and security headers
const DEFAULT = DEFAULT_CONFIG;
const security = {
  'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
};
const json = (value,status=200) => new Response(JSON.stringify(value),{status,headers:{...security,'Content-Type':'application/json; charset=utf-8'}});
const html = (value,status=200) => new Response(value,{status,headers:{...security,'Content-Type':'text/html; charset=utf-8'}});

// MARK: Public static resources never contain account-specific data. Revalidate on deployment.
const publicAssets=new Set(['/design-picker.js','/design-rules.js','/snowos.css','/snowos.js','/snowos-models.js','/snowos-strings.js','/snowos-locale.js','/updates.css','/updates.js','/community.js','/community.css','/community-i18n.js','/museum.js','/museum.css','/museum-models.js','/ipod.js','/ipod.css','/favicon.svg','/app.js','/model.js','/theme.css','/appearance.js','/dock.js','/localization.js','/translations-about.js','/translations-ui.js','/translations-core.js','/language-choice.js','/language-bootstrap.js','/forum.js','/forum.css','/sakura.css','/sync.js','/failover.js','/assets/tokyo-sakura.webp','/assets/snow-fox.webp','/account.js','/account.css','/assets/leon-profile.jpeg']);
let portraitBytes;
const binaryCache=new Map();
function staticAsset(req,path,privateAsset=false){
 if(Object.hasOwn(BINARY_ASSETS,path)){if(!['GET','HEAD'].includes(req.method))return json({error:'Methode nicht erlaubt.'},405);if(!binaryCache.has(path))binaryCache.set(path,Uint8Array.from(atob(BINARY_ASSETS[path]),c=>c.charCodeAt(0)));return new Response(req.method==='HEAD'?null:binaryCache.get(path),{headers:{...security,'Content-Type':'image/webp','Cache-Control':'public, max-age=3600'}})}
 if(!['GET','HEAD'].includes(req.method))return json({error:'Methode nicht erlaubt.'},405);
 const type=path.endsWith('.js')?'text/javascript; charset=utf-8':path.endsWith('.css')?'text/css; charset=utf-8':path.endsWith('.svg')?'image/svg+xml':path.endsWith('.jpeg')?'image/jpeg':'text/html; charset=utf-8';
 const etag=ASSET_ETAGS[path],headers={...security,'Content-Type':type,'Cache-Control':privateAsset?'private, no-cache':'public, no-cache',...(etag?{ETag:etag}:{})};
 if(etag&&(req.headers.get('if-none-match')||'').split(',').some(value=>value.trim().replace(/^W\//,'')===etag||value.trim()==='*'))return new Response(null,{status:304,headers});
 let body=ASSETS[path];if(path==='/assets/leon-profile.jpeg')body=portraitBytes||=(Uint8Array.from(atob(LEON_PHOTO_BASE64),c=>c.charCodeAt(0)));
 return new Response(req.method==='HEAD'?null:body,{headers});
}

// MARK: Owner-controlled team membership, separate from public Site viewing rights
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function access(req,env) {
  const local=await passkeyPermissions(req,env);if(local)return local;
  const userId=req.headers.get('oai-authenticated-user-id');
  const email=(req.headers.get('oai-authenticated-user-email')||'').trim().toLowerCase();
  if(!userId)return {owner:false,canEdit:false,canPublish:false,role:'visitor'};
  let isOwner=false;

  if(env.OWNER_USER_ID)isOwner=userId===env.OWNER_USER_ID;
  else if(env.OWNER_EMAIL&&email===env.OWNER_EMAIL.trim().toLowerCase()){
    await env.DB.prepare('INSERT OR IGNORE INTO site_owner_identity (id,user_id) VALUES (1,?)').bind(userId).run();
    isOwner=(await env.DB.prepare('SELECT user_id FROM site_owner_identity WHERE id = 1').first())?.user_id===userId;
  }
  // Server-side seed imports the one existing, user-authorized collaborator once.
  // Revocation keeps its row, so it cannot be recreated by this bootstrap.
  let seeds=[];try{seeds=JSON.parse(env.INITIAL_EDITOR_EMAILS||'[]')}catch{console.error('Invalid initial editor configuration')}
  for(const address of Array.isArray(seeds)?seeds.slice(0,3):[]){
    if(typeof address==='string'&&emailPattern.test(address)){
      const normalized=address.trim().toLowerCase(),now=new Date().toISOString();
      await env.DB.prepare("INSERT OR IGNORE INTO site_team (email,role,active,created_at,updated_at,changed_by) VALUES (?,'publisher',1,?,?,?)").bind(normalized,now,now,'initial-owner-authorization').run();
    }
  }
  if(isOwner)return {owner:true,canEdit:true,canPublish:true,role:'owner'};
  let member=await env.DB.prepare('SELECT user_id,role FROM site_team WHERE email = ? AND active = 1').bind(email).first();
  if(!member)return {owner:false,canEdit:false,canPublish:false,role:'visitor'};
  if(!member.user_id){await env.DB.prepare('UPDATE site_team SET user_id = ? WHERE email = ? AND user_id IS NULL AND active = 1').bind(userId,email).run();member=await env.DB.prepare('SELECT user_id,role FROM site_team WHERE email = ? AND active = 1').bind(email).first();}
  if(member?.user_id!==userId)return {owner:false,canEdit:false,canPublish:false,role:'visitor'};
  return {owner:false,canEdit:true,canPublish:member.role==='publisher',role:member.role};
}

async function latest(env,published=false) {
  const row = await env.DB.prepare('SELECT * FROM site_versions '+(published?"WHERE kind = 'publish' ":'')+'ORDER BY revision DESC LIMIT 1').first();
  return row ? {config:normalizeConfig(JSON.parse(row.document)),revision:row.revision,createdAt:row.created_at,kind:row.kind} : {config:normalizeConfig(DEFAULT),revision:0,createdAt:null,kind:'initial'};
}

async function version(env,revision) {
  if (revision === 0) return {config:normalizeConfig(DEFAULT),revision:0,createdAt:null,kind:'initial'};
  if (!Number.isSafeInteger(revision) || revision < 0) return null;
  const row = await env.DB.prepare('SELECT * FROM site_versions WHERE revision = ?').bind(revision).first();
  return row ? {config:normalizeConfig(JSON.parse(row.document)),revision:row.revision,createdAt:row.created_at,kind:row.kind} : null;
}

async function readBody(req,limit=1510000) {
  if (Number(req.headers.get('content-length')||0) > limit) throw Object.assign(new Error('Inhalt zu groß.'),{status:413});
  const reader=req.body?.getReader(); if(!reader) throw Object.assign(new Error('Inhalt fehlt.'),{status:400});
  const chunks=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw Object.assign(new Error('Inhalt zu groß.'),{status:413})}chunks.push(value)}
  const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length}
  try{const body=JSON.parse(new TextDecoder().decode(bytes));if(!body||typeof body!=='object'||Array.isArray(body))throw Error();return body;}catch{throw Object.assign(new Error('Ungültiges JSON.'),{status:400})}
}

// MARK: Public pages remain anonymous; all draft and editor routes authorize on the server
const handler = {
  async fetch(req,env,context={}) {
    try {
      const url=new URL(req.url), path=url.pathname;
      function standalonePage(source){
        const requested=selectedLanguage(req), lang=['de','en','th','ja','ko'].includes(requested)?requested:'en';
        const response=html(req.method==='HEAD'?null:source.replace('<html lang="de"','<html lang="'+lang+'"'));
        response.headers.set('Content-Language',lang);response.headers.set('Cache-Control','private, no-store');return response;
      }
      function localizedPage(source,status=200) {
        const language=selectedLanguage(req);
        const content=source==null?null:localizedHTML(source,language).replace('</head>','<script type="module" src="/language-bootstrap.js"></script></head>');
        const response=html(content,status);
        response.headers.set('Content-Language',language);
        response.headers.set('Cache-Control','private, no-store');
        return response;
      }
      if(publicAssets.has(path))return staticAsset(req,path);
      if(path==='/localize.js')return new Response(localizationScript(selectedLanguage(req)),{headers:{...security,'Content-Type':'text/javascript; charset=utf-8'}});
      const replication=await replicationBootstrapRoute(req,env);if(replication)return replication;
      env=sharedEnvironment(env);if(env.SNOW_REPLICATION_MODE==='bidirectional')env={...env,DB:groupedDB(env.DB)};
      if(path==='/api/sync/pulse'){
        if(req.method!=='GET')return json({error:'Methode nicht erlaubt.'},405);
        await env.DB.prepare('SELECT 1 AS ready').first();
        return json({ok:true});
      }
      if(env.SNOW_REPLICATION_MODE==='bidirectional'&&((path.startsWith('/api/')&&!['/api/session','/api/content','/api/news','/api/health'].includes(path))||['/editor','/editor/','/editor.html'].includes(path))&&await env.DB.prepare("SELECT 1 blocked FROM snow_sync_conflicts WHERE table_name IN ('auth_users','auth_credentials','auth_policy','auth_domains','site_team','site_owner_identity','forum_moderators','forum_sanctions') LIMIT 1").first())return json({error:'Sicherheitsänderungen stehen im Konflikt. Kontozugriffe bleiben bis zur Klärung gesperrt.'},503);
      const native=await nativeRequest(req,env,context,handler);if(native)return native;
      if(path==='/api/internal/restore'){return restoreRoute(req,env,readBody);}
      if(path==='/api/internal/status'){if(env.PRIVATE_SERVICE_ACCESS!=='1')return json({error:'Nicht freigegeben'},403);return json(await operations(env));}
      if(path==='/api/internal/maintenance'){if(env.PRIVATE_SERVICE_ACCESS!=='1')return json({error:'Nicht freigegeben'},403);if(req.method!=='POST')return json({error:'POST erforderlich'},405);return json(await runMaintenance(env,handler,url.origin,{scheduled:true,actor:'private-site-task'}));}
      req=await attachPasskeyIdentity(req,env);
      const permissions=await access(req,env),isOwner=permissions.owner,canEdit=permissions.canEdit;
      if(path==='/api/editor/snowengine'){
        if(!canEdit)return json({error:'Zugriff verweigert.'},403);
        if(req.method!=='GET')return json({error:'Methode nicht erlaubt.'},405);
        const probe=async origin=>{const started=Date.now();try{const response=await fetch(origin+'/api/health',{redirect:'error',signal:AbortSignal.timeout(5000)});return {httpStatus:response.status,latencyMs:Date.now()-started,checkedAt:new Date().toISOString()};}catch{return {status:'unreachable',checkedAt:new Date().toISOString()};}};
        const database=await env.DB.prepare('SELECT 1 AS ok').first();
        const [vercel,work]=await Promise.all([probe('https://snowdesktop.vercel.app'),probe('https://snowdesktop.julian-koeser.chatgpt.site')]);
        const conflicts=await env.DB.prepare('SELECT COUNT(*) AS count FROM snow_sync_conflicts').first();
        const response=json({checkedAt:new Date().toISOString(),vercel,work,database:{querySucceeded:Number(database?.ok)===1},replication:{mode:env.SNOW_REPLICATION_MODE||'not configured',conflicts:Number(conflicts?.count)},github:{status:'not connected to telemetry'},resourceUsage:{status:'not available'},providerLogs:{status:'not available'}});
        response.headers.set('Cache-Control','no-store');return response;
      }
      if(path==='/api/editor/account-control'){
        if(!canEdit)return json({error:'Zugriff verweigert.'},403);
        if(req.method==='GET')return json({users:(await env.DB.prepare("SELECT id,name,role,active,suspended_until FROM auth_users WHERE role='visitor' ORDER BY created_at DESC LIMIT 300").all()).results});
        if(req.method!=='POST'||req.headers.get('origin')!==url.origin)return json({error:'Ungültige Anfrage.'},403);
        await requireFresh(req,env);
        const b=await readBody(req,12000);
        if(b.action==='delete'){
          if(typeof b.id!=='string'||b.confirmation!=='KONTO LÖSCHEN'||b.id===req.headers.get('oai-authenticated-user-id'))return json({error:'Ungültige Löschbestätigung.'},400);
          await deleteVisitorAccount(env,b.id);
          await audit(env,req.headers.get('oai-authenticated-user-id'),'account-control-delete',{completed:true});
          return json({ok:true});
        }
        if(typeof b.id!=='string'||typeof b.active!=='boolean'||typeof b.reason!=='string'||b.reason.trim().length<5||b.reason.length>500)return json({error:'Ungültige Kontomaßnahme.'},400);
        const actor=req.headers.get('oai-authenticated-user-id');
        if(b.id===actor)return json({error:'Eigenes Konto geschützt.'},403);
        const until=b.active||b.until==null?null:Number(b.until);
        if(until!==null&&(!Number.isSafeInteger(until)||until<=Date.now()||until>Date.now()+366*86400000))return json({error:'Ungültiges Ablaufdatum.'},400);
        const result=await env.DB.batch([
          env.DB.prepare("UPDATE auth_users SET active=?,suspended_until=?,auth_version=auth_version+1 WHERE id=? AND role='visitor'").bind(b.active?1:0,until,b.id),
          env.DB.prepare("DELETE FROM auth_sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM auth_users WHERE id=? AND role='visitor')").bind(b.id,b.id)
        ]);
        if(!result[0].meta.changes)return json({error:'Konto nicht gefunden oder geschützt.'},403);
        await audit(env,actor,'account-control',{id:b.id,active:b.active,reason:b.reason.trim()});
        return json({ok:true});
      }
      function inspectPage(source){
        return source&&canEdit&&url.searchParams.has('preview')&&url.searchParams.get('inspect')==='1'
          ? source.replace(/<\/body>/i,'<script defer src="/design-picker.js"></script></body>'):source;
      }
      async function pageDesign(source, scope) {
        const draft=canEdit&&url.searchParams.has('preview');
        const selected=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);
        return inspectPage(selected?stylePage(source,selected.config,scope):source);
      }
      const accountConfig=await accountSettingsRoute(req,env,permissions,readBody,requireFresh,audit);if(accountConfig)return accountConfig;
      const modAdmin=await moderationAdminRoute(req,env,permissions,readBody,requireFresh);if(modAdmin)return modAdmin;
      const domain=await authDomainRoute(req,env,permissions,readBody,audit,requireFresh);if(domain)return domain;
      const auth=await passkeyRoute(req,env,permissions,readBody,audit);if(auth)return auth;
      const connection=await connectionRoute(req,env,permissions,readBody,audit);if(connection)return connection;
      if(path==='/account'||path==='/account/'||path==='/account.html'){
        if(!['GET','HEAD'].includes(req.method))return json({error:'Methode nicht erlaubt.'},405);
        const draft=url.searchParams.has('preview');
        if(draft&&!canEdit)return json({error:'Zugriff verweigert.'},403);
        const selected=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);
        if(!selected)return html('Version nicht gefunden.',404);
        let actions;
        try{actions=renderAccountHTML(selected.config.accountHTML)}catch(error){
          if(draft)return html('Das HTML im Entwurf ist ungültig. Bitte die Passkey-Platzhalter und erlaubten HTML-Elemente prüfen.',400);
          actions=renderAccountHTML();
        }
        let page=ASSETS['/account.html'].replace('<!-- snow:account-actions -->',()=>actions);
        if(draft)page=page.replace('<body>','<body data-account-preview>');
        const response=localizedPage(req.method==='HEAD'?null:stylePage(page,selected.config,'account'));
        response.headers.set('Content-Security-Policy',security['Content-Security-Policy'].replace("frame-ancestors 'self'","frame-ancestors 'none'"));
        response.headers.set('X-Frame-Options','DENY');
        response.headers.set('Permissions-Policy','publickey-credentials-get=(self), publickey-credentials-create=(self), camera=(), microphone=(), geolocation=()');
        return response;
      }
      const appAccess=await nativeAccessRoute(req,env,permissions,readBody);if(appAccess)return appAccess;
      const sourceResult=await sourceRoute(req,env,permissions,readBody);if(sourceResult)return sourceResult;
      if(!context.internalCheck){const gated=await protectedPublic(req,env,permissions);if(gated)return gated}
      if(['/snowos','/updates','/api/release-history'].includes(path)){
        if(!['GET','HEAD'].includes(req.method))return json({error:'Methode nicht erlaubt.'},405);
        if(path==='/api/release-history'){
          const state=await operations(env);
          const note={de:'Community, Museum und SnowID Secure im Aqua-Design.',en:'Community, Museum and SnowID Secure with the Aqua interface.',th:'ชุมชน พิพิธภัณฑ์ และ SnowID Secure ในรูปแบบ Aqua',ja:'Aquaデザインのコミュニティ、ミュージアム、SnowID Secure。',ko:'Aqua 디자인의 커뮤니티, 박물관 및 SnowID Secure.'};
          return json({project:'SnowDesktop',release:BUILD_INFO.release,updated:BUILD_INFO.builtAt,maintenance:{active:!!state?.maintenance?.enabled},history:[{version:BUILD_INFO.release,translations:note},{version:'Version X',note:'Bestehende Vercel-Version; Konto, SnowOS und Apple-Sammlung. Keine Behauptung über vollständig getestete Authentifizierung oder Work-Synchronisierung.'}]});
        }
        const response=standalonePage(await pageDesign(ASSETS[path+'.html'],path.slice(1)));
        if(path==='/snowos')response.headers.set('Content-Security-Policy',security['Content-Security-Policy'].replace("connect-src 'self'","connect-src 'self' https://commons.wikimedia.org"));
        return response;
      }
      if(path==='/api/snow-collection')return await collectionRoute(req,env,readBody);
      if(path==='/visitor-locale')return json(visitorLocale(req));
      if(['/museum','/museum/','/apple-museum','/functions/apple-museum','/functions/museum'].includes(path)){
        if(!['GET','HEAD'].includes(req.method))return json({error:'Methode nicht erlaubt.'},405);
        const lang=selectedLanguage(req), choice=url.searchParams.get('lang')||languageCookie(req.headers.get('cookie')||'')||'auto';
        const page=renderMuseum(lang,url.searchParams.get('item')||'wii',choice);
        const response=html(req.method==='HEAD'?null:await pageDesign(page,'museum'));
        response.headers.set('Content-Language',['de','en','th','ja','ko'].includes(lang)?lang:'en');return response;
      }
      if(path==='/api/snow-public-versions'){
        if(req.method!=='GET')return json({error:'Methode nicht erlaubt.'},405);
        const rows=await env.DB.prepare("SELECT revision,kind,created_at FROM site_versions WHERE kind='publish' ORDER BY revision DESC LIMIT 60").all();return json({versions:rows.results});
      }
      if(path==='/api/news'){const draft=url.searchParams.has('preview')&&canEdit;const selected=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);if(!selected)return json({error:'Version nicht gefunden.'},404);return newsRoute(req,selected.config.news);}
      const forum=await forumRoute(req,env,permissions,readBody);if(forum)return forum;
      if(['/community','/community/','/forum','/forum/','/functions/community'].includes(path)){
       if(!['GET','HEAD'].includes(req.method))return json({error:'Methode nicht erlaubt.'},405);
       const page = ASSETS['/community.html'];
       return standalonePage(await pageDesign(url.searchParams.get('embed') === '1' ? page.replace('<body>', '<body class="desktop-tab">') : page,'community'));
      }
      if(path==='/forum/classic'){const draft=url.searchParams.has('preview')&&canEdit;const selected=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);return localizedPage(inspectPage(stylePage(themedHTML(ASSETS['/forum.html'],selected?.config.appearance.theme),selected?.config||{},'forum')));}
      const extra=await operationsRoute(req,env,permissions,{latest,version,handler,readBody,requireFresh});if(extra)return extra;
      if(path==='/functions/ipod'||path==='/functions/ipod-behavior.js'){
        const draft=url.searchParams.has('preview');if(draft&&!canEdit)return json({error:'Zugriff verweigert.'},403);
        const data=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);if(!data)return json({error:'Version nicht gefunden.'},404);
        if(path.endsWith('.js'))return new Response(behaviorWorker(data.config.ipodBehavior?.enabled?data.config.ipodBehavior.code:''),{headers:{...security,'Content-Type':'text/javascript; charset=utf-8','Content-Security-Policy':"default-src 'none'; connect-src 'none'; script-src 'none'; worker-src 'none'"}});
        const response=localizedPage(inspectPage(stylePage(ASSETS['/ipod.html'],data.config,'ipod')));response.headers.set('Content-Security-Policy',security['Content-Security-Policy']+"; worker-src 'self'; media-src 'self' blob:");return response;
      }
      if(path==='/api/session') return json({...permissions,signedIn:!!req.headers.get('oai-authenticated-user-id'),visitorLocale:visitorLocale(req)});
      if(path==='/api/content') { const data=await latest(env,true); return req.method==='GET'?json({...data,config:publicConfig(data.config)}):json({error:'Methode nicht erlaubt.'},405); }

      if(path.startsWith('/functions/')) {
        if(req.method!=='GET') return json({error:'Methode nicht erlaubt.'},405);
        const draft=url.searchParams.has('preview');
        if(draft&&!canEdit) return json({error:'Zugriff verweigert.'},403);
        const data=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);
        let tabID;try{tabID=decodeURIComponent(path.slice(11))}catch{return json({error:'Ungültige Seitenkennung.'},400)}
        const tab=data?.config.tabs.find(tab=>tab.id===tabID&&tab.kind==='html'&&(draft||tab.enabled));
        if(!tab) return html('Nicht gefunden.',404);
        let body=tab.body.replace(/(<img\b[^>]*\bsrc=)(["'])media:([a-z0-9-]+)\2/gi,(match,start,quote,id)=>{const m=data.config.media.find(m=>m.id===id);return m?start+quote+m.data+quote:match});
        if(tab.image){const src=tab.image.startsWith('media:')?data.config.media.find(m=>m.id===tab.image.slice(6))?.data:tab.image;const esc=v=>String(v||'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');const image='<img class="founder-photo" src="'+esc(src)+'" alt="'+esc(tab.imageAlt||tab.title)+'">';body=/<img\b/i.test(body)?body.replace(/<img\b[^>]*>/i,image):body.replace(/<body[^>]*>/i,m=>m+image);}
        // The desktop already supplies window chrome; retain the newsroom tools and content only.
        if(/class=["']safari["']/.test(body))body=body.replace('</head>','<style>'+NEWSROOM_STYLE+'</style></head>');
        // The known newsroom date formatter follows the same language as its chrome.
        if(body.includes('MARK: SnowDesktop Newsroom Engine'))body=body.replaceAll('toLocaleTimeString("de-DE")','toLocaleTimeString(document.documentElement.lang || "de-DE")');
        return new Response(localizedHTML(inspectPage(stylePage(themedHTML(body,data.config.appearance.theme),data.config,'tab-'+tabID)),selectedLanguage(req),{inline:true}),{headers:{...security,'Content-Type':'text/html; charset=utf-8',
          'Content-Security-Policy':"sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; default-src https: data: blob: 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'none'"}});
      }

      if(path==='/api/editor'||path.startsWith('/api/editor/')) {
        if(!canEdit) return json({error:'Dieses Konto hat keinen Bearbeitungszugriff.'},403);
        if(path==='/api/editor/team') {
          if(!isOwner)return json({error:'Nur der Eigentümer verwaltet Teamzugänge.'},403);
          if(req.method==='GET'){
            const {results}=await env.DB.prepare('SELECT email,role,active,created_at,updated_at,user_id FROM site_team ORDER BY created_at ASC').all();
            return json({members:results.map(m=>({email:m.email,role:m.role,active:!!m.active,createdAt:m.created_at,hasSignedIn:!!m.user_id})),limit:3});
          }
          if(req.method!=='POST')return json({error:'Methode nicht erlaubt.'},405);
          if(req.headers.get('origin')!==url.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return json({error:'Ungültige Anfrage.'},403);
          const body=await readBody(req),email=typeof body?.email==='string'?body.email.trim().toLowerCase():'';
          if(email.length>254||!emailPattern.test(email))return json({error:'Bitte eine gültige Konto-E-Mail-Adresse eingeben.'},400);
          if(email===(env.OWNER_EMAIL||'').trim().toLowerCase())return json({error:'Dein Eigentümerzugang wird nicht über das Team geändert.'},400);
          const now=new Date().toISOString(),actor=req.headers.get('oai-authenticated-user-id');
          if(body.action==='revoke'){
            await env.DB.prepare('UPDATE site_team SET active = 0, updated_at = ?, changed_by = ? WHERE email = ?').bind(now,actor,email).run();
            return json({ok:true});
          }
          if(body.action!=='grant'||!['editor','publisher'].includes(body.role))return json({error:'Ungültige Team-Einstellung.'},400);
          const result=await env.DB.prepare("INSERT INTO site_team (email,role,active,created_at,updated_at,changed_by) SELECT ?,?,1,?,?,? WHERE (SELECT COUNT(*) FROM site_team WHERE active = 1) < 3 OR EXISTS (SELECT 1 FROM site_team WHERE email = ? AND active = 1) ON CONFLICT(email) DO UPDATE SET role = excluded.role,active = 1,updated_at = excluded.updated_at,changed_by = excluded.changed_by")
            .bind(email,body.role,now,now,actor,email).run();
          return result.meta.changes?json({ok:true}):json({error:'Es sind bereits drei Teamzugänge aktiv. Entferne zuerst einen bestehenden Zugang.'},400);
        }
        if(path==='/api/editor/publish'&&!permissions.canPublish)return json({error:'Dein Zugang erlaubt Entwürfe, aber keine Veröffentlichung.'},403);
        if(req.method==='GET') {
          if(path==='/api/editor/versions') {
            const before=url.searchParams.has('before')?Number(url.searchParams.get('before')):Number.MAX_SAFE_INTEGER;
            if(!Number.isSafeInteger(before)||before<1) return json({error:'Ungültige Versionsnummer.'},400);
            const {results}=await env.DB.prepare('SELECT revision,kind,created_at FROM site_versions WHERE revision < ? ORDER BY revision DESC LIMIT 51').bind(before).all();
            const more=results.length>50,versions=results.slice(0,50);
            if(!more) versions.push({revision:0,kind:'initial',created_at:null});
            return json({versions,nextBefore:more?versions.at(-1).revision:null});
          }
          if(path==='/api/editor/version') {
            const found=await version(env,Number(url.searchParams.get('id')));
            return found?json(found):json({error:'Version nicht gefunden.'},404);
          }
          if(path==='/api/editor') return json({...await latest(env),permissions,publishedRevision:(await latest(env,true)).revision});
          return json({error:'Nicht gefunden.'},404);
        }
        if(req.method!=='POST') return json({error:'Methode nicht erlaubt.'},405);
        if(!['/api/editor/save','/api/editor/publish','/api/editor/validate'].includes(path)) return json({error:'Nicht gefunden.'},404);
        if(req.headers.get('origin')!==url.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'')) return json({error:'Ungültige Anfrage.'},403);
        const body=await readBody(req);
        let config;try{config=normalizeConfig(body?.config)}catch(error){return json({error:error.message},400)}
        if(path==='/api/editor/validate') return json({config});
        if(!Number.isSafeInteger(body.revision)||body.revision<0) return json({error:'Ungültige Versionsnummer.'},400);
        const current=await latest(env);
        if(current.revision!==body.revision) return json({error:'Eine neuere Version wurde gespeichert. Exportiere deine Bearbeitung und lade anschließend den aktuellen Stand.',conflict:true},409);
        const kind=path.endsWith('/publish')?'publish':'draft';
        if(kind==='publish'){try{validateCode(config)}catch(e){return json({error:'Veröffentlichung gestoppt: '+e.message},400)}await backup(env,await latest(env,true),'Vor Veröffentlichung')}
        if(kind==='draft'&&JSON.stringify(current.config)===JSON.stringify(config)) return json({revision:current.revision,createdAt:current.createdAt,kind:current.kind});
        const createdAt=new Date().toISOString();
        const saved=await env.DB.prepare('INSERT INTO site_versions (revision,kind,document,created_at,author_id) SELECT ?,?,?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM site_versions) = ?')
          .bind(nextRevision(env,body.revision),kind,JSON.stringify(config),createdAt,req.headers.get('oai-authenticated-user-id'),body.revision).run();
        if(saved.meta.changes)await audit(env,req.headers.get('oai-authenticated-user-id'),'content.'+kind,{revision:nextRevision(env,body.revision)});
        return saved.meta.changes?json({revision:nextRevision(env,body.revision),createdAt,kind}):json({error:'Eine neuere Version wurde gespeichert. Bitte Bearbeitung exportieren und neu laden.',conflict:true},409);
      }

      if(path==='/editor'||path==='/editor/'||path==='/editor.html') {
        if(!req.headers.get('oai-authenticated-user-id')) return env.AUTH_MODE==='passkey-only'?Response.redirect(new URL('/account',req.url),303):localizedPage(ASSETS['/signin.html']);
        if(!canEdit) return localizedPage(ASSETS['/signin.html'].replace('Melde dich mit deinem Passkey oder ChatGPT-Konto an.','Dieses Konto hat noch keinen Bearbeitungszugriff. Bitte den Eigentümer um Freigabe deiner Konto-ID oder deines ChatGPT-Kontos bitten.').replace('href="/signin-with-chatgpt?return_to=%2Feditor"','href="/signout-with-chatgpt?return_to=%2Feditor"').replace('Mit ChatGPT anmelden','Konto wechseln'),403);
        return localizedPage(themedHTML(ASSETS['/editor.html'],(await latest(env)).config.appearance.theme));
      }
      if((path==='/editor.js'||path==='/preview-bridge.js')&&!canEdit) return json({error:'Zugriff verweigert.'},403);
      if(path==='/'||path==='/index.html') {
        const draft=url.searchParams.has('preview')&&canEdit;
        const selected=draft&&url.searchParams.has('revision')?await version(env,Number(url.searchParams.get('revision'))):await latest(env,!draft);
        if(!selected)return html('Version nicht gefunden.',404);
        const {config}=selected;
        if(config.code.enabled){
          const params=draft?'?preview=1&revision='+selected.revision:'';
          return html('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SnowDesktop</title><style>body{margin:0}iframe{width:100%;height:100dvh;border:0;display:block}</style><iframe id="codeSiteFrame" title="SnowDesktop" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" src="/code-site'+params+'"></iframe>'+(draft?'<script src="/preview-bridge.js"></script>':'<script defer src="/sync.js"></script>')+'</html>');
        }
        const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
        const page=themedHTML(ASSETS['/index.html'],config.appearance.theme).replace(/<title>[\s\S]*?<\/title>/,'<title>'+escape(config.title)+'</title>').replace('</head>','<meta name="description" content="'+escape(config.seo.description)+'"><meta name="robots" content="'+(config.seo.indexable?'index,follow':'noindex,nofollow')+'"></head>');
        const styled=inspectPage(stylePage(page,config,'desktop'));
        return localizedPage(draft?styled.replace('</body>','<script src="/preview-bridge.js"></script></body>'):styled);
      }
      const assetPath=path;
      if(ASSETS[assetPath]&&assetPath!=='/signin.html')return staticAsset(req,assetPath,['/editor.js','/preview-bridge.js'].includes(assetPath));
      return html('Nicht gefunden.',404);
    } catch(error) {
      if(error.status) return json({error:error.message},error.status);
      console.error('SnowDesktop request failed:',error.message);
      try{await audit(env,'server','runtime.error',{path:new URL(req.url).pathname,message:'Interner Serverfehler. Details im geschützten Hosting-Protokoll.'})}catch{}
      return json({error:'Vorübergehend nicht verfügbar. Dein veröffentlichter Stand wurde nicht verändert. Bitte später erneut versuchen.'},503);
    }
  }
};
export default {...handler,async fetch(req,env,context={}){const response=await handler.fetch(req,env,context);if(shouldScheduleSync(req)&&response.ok){if(env.SNOW_REPLICATION_MODE==='bidirectional'&&env.NEON_DATABASE_URL&&context.waitUntil)context.waitUntil(synchronize(env.DB,()=>replicationDatabase(env.NEON_DATABASE_URL)).catch(()=>{}));else scheduleOutbound(context,env,()=>replicationDatabase(env.NEON_DATABASE_URL));}return response;},async scheduled(event,env,ctx){env=sharedEnvironment(env);if(env.SNOW_REPLICATION_MODE==='bidirectional')env={...env,DB:groupedDB(env.DB)};const task=cleanupAuth(env).then(()=>runMaintenance(env,handler,env.PUBLIC_ORIGIN||'https://snowdesktop.invalid',{scheduled:true,actor:'cloudflare-cron'}));if(ctx?.waitUntil)ctx.waitUntil(task);else await task;}};
