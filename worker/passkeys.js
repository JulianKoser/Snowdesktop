import {previousOrigin} from '../portable/site-origins.js';
import {ensureAccountProfile} from './moderation.js';
import {accountSettings} from './account-settings.js';
import {passkeyContext,domainState} from './auth-domains.js';
import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server';
// MARK: First-party WebAuthn. Private keys stay with the user's authenticator.
const SESSION='__Host-snow-session',CHALLENGE='__Host-snow-challenge';
const verifiedIdentities=new WeakMap();
const now=()=>new Date().toISOString();
const validName=name=>typeof name==='string'&&name.trim().length>=2&&name.trim().length<=60&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(name);
const generatedName=()=> 'Gast-'+random().slice(0,12);
export const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const b64=v=>btoa(String.fromCharCode(...v)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
function cookie(req,key){return(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(key+'='))?.slice(key.length+1)||'';}
function reply(value,status=200,cookies=[]){const headers=new Headers({'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});for(const c of cookies)headers.append('set-cookie',c);return new Response(JSON.stringify(value),{status,headers});}
const setCookie=(key,value,seconds)=>`${key}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${seconds}`;
export async function passkeyPermissions(req,env){const id=req.headers.get('oai-authenticated-user-id');if(!id?.startsWith('pk:'))return null;const cached=verifiedIdentities.get(req);if(cached)return cached;const u=await env.DB.prepare('SELECT role,active FROM auth_users WHERE id=?').bind(id).first();const role=u?.active?u.role:'visitor';return {owner:role==='owner',canEdit:['owner','publisher','editor'].includes(role),canPublish:['owner','publisher'].includes(role),role};}
const idleMinutes=role=>role==='visitor'?30:15;
export async function cleanupAuth(env){
 const stamp=Date.now();
 await env.DB.batch([
  env.DB.prepare("DELETE FROM auth_sessions WHERE expires<=? OR hash IN (SELECT s.hash FROM auth_sessions s JOIN auth_session_meta m ON m.hash=s.hash JOIN auth_users u ON u.id=s.user_id LEFT JOIN auth_session_activity a ON a.hash=s.hash WHERE COALESCE(a.last_seen,m.authenticated_at)<=?-CASE WHEN u.role='visitor' THEN 1800000 ELSE 900000 END)").bind(stamp,stamp),
  env.DB.prepare('DELETE FROM auth_session_activity WHERE hash NOT IN (SELECT hash FROM auth_sessions)'),
  env.DB.prepare('DELETE FROM auth_session_meta WHERE hash NOT IN (SELECT hash FROM auth_sessions)'),
  env.DB.prepare('DELETE FROM auth_challenges WHERE expires<=?').bind(stamp),
  env.DB.prepare('DELETE FROM auth_limits WHERE expires<=?').bind(stamp),
  env.DB.prepare('DELETE FROM auth_rate_secrets WHERE expires<=?').bind(stamp),
  env.DB.prepare('DELETE FROM auth_security_events WHERE created_at<?').bind(stamp-30*86400000),
 ]);
}
async function securityEvent(env,uid,action){
 await env.DB.batch([
  env.DB.prepare('INSERT INTO auth_security_events (user_id,action,created_at) VALUES (?,?,?)').bind(uid,action,Date.now()),
  env.DB.prepare('DELETE FROM auth_security_events WHERE user_id=? AND id NOT IN (SELECT id FROM auth_security_events WHERE user_id=? ORDER BY id DESC LIMIT 100)').bind(uid,uid),
 ]);
}
export async function attachPasskeyIdentity(req,env){
 const token=cookie(req,SESSION);if(!/^[a-f0-9]{64}$/.test(token))return req;
 const tokenHash=await hash(token),stamp=Date.now();
 const row=await env.DB.prepare("SELECT s.user_id,u.role,COALESCE(a.last_seen,m.authenticated_at) last_seen FROM auth_sessions s JOIN auth_session_meta m ON m.hash=s.hash JOIN auth_users u ON u.id=s.user_id LEFT JOIN auth_session_activity a ON a.hash=s.hash WHERE s.hash=? AND s.expires>? AND m.origin=? AND m.auth_version=u.auth_version AND u.active=1 AND COALESCE(a.last_seen,m.authenticated_at)>?-CASE WHEN u.role='visitor' THEN 1800000 ELSE 900000 END AND (u.role='visitor' OR m.authenticated_at>?-3600000)").bind(tokenHash,stamp,new URL(req.url).origin,stamp,stamp).first();
 if(!row)return req;
 if(stamp-row.last_seen>60000)await env.DB.prepare('INSERT INTO auth_session_activity (hash,last_seen) SELECT hash,? FROM auth_sessions WHERE hash=? ON CONFLICT(hash) DO UPDATE SET last_seen=excluded.last_seen').bind(stamp,tokenHash).run();
 const h=new Headers(req.headers);h.set('oai-authenticated-user-id',row.user_id);h.set('oai-authenticated-user-email','');const authenticated=new Request(req,{headers:h});const role=row.role;verifiedIdentities.set(authenticated,{owner:role==='owner',canEdit:['owner','publisher','editor'].includes(role),canPublish:['owner','publisher'].includes(role),role});return authenticated;
}
async function rateLimit(req,env,kind){
 const stamp=Date.now(),bucket=Math.floor(stamp/600000);
 await env.DB.prepare('INSERT OR IGNORE INTO auth_rate_secrets (bucket,secret,expires) VALUES (?,?,?)').bind(bucket,random(),(bucket+1)*600000).run();
 const {secret}=await env.DB.prepare('SELECT secret FROM auth_rate_secrets WHERE bucket=?').bind(bucket).first();
 const keyMaterial=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const key=b64(new Uint8Array(await crypto.subtle.sign('HMAC',keyMaterial,new TextEncoder().encode(`${req.headers.get('cf-connecting-ip')||'unknown'}:${kind}:${bucket}`))));
 const row=await env.DB.prepare('INSERT INTO auth_limits (key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,(bucket+1)*600000).first();return row.count<=(kind==='register'?10:60);
}
async function challenge(req,env,options,kind,document){const previous=cookie(req,CHALLENGE);if(/^[a-f0-9]{64}$/.test(previous))await env.DB.prepare('DELETE FROM auth_challenges WHERE id=?').bind(await hash(previous)).run();const token=random();await env.DB.prepare('DELETE FROM auth_challenges WHERE expires<?').bind(Date.now()).run();await env.DB.prepare('DELETE FROM auth_sessions WHERE expires<?').bind(Date.now()).run();await env.DB.prepare('INSERT INTO auth_challenges VALUES (?,?,?,?,?)').bind(await hash(token),options.challenge,kind,JSON.stringify(document),Date.now()+300000).run();return reply(options,200,[setCookie(CHALLENGE,token,300)]);}
async function consume(req,env,kind){const token=cookie(req,CHALLENGE);if(!/^[a-f0-9]{64}$/.test(token))return null;const r=await env.DB.prepare('DELETE FROM auth_challenges WHERE id=? RETURNING *').bind(await hash(token)).first();return r&&r.kind===kind&&r.expires>Date.now()?r:null;}
// A privileged passkey session must be freshly confirmed before changing access.
export async function requireFresh(req,env){
 const uid=req.headers.get('oai-authenticated-user-id')||'';if(!uid.startsWith('pk:'))return;
 const token=cookie(req,SESSION);const row=/^[a-f0-9]{64}$/.test(token)?await env.DB.prepare('SELECT 1 ok FROM auth_sessions s JOIN auth_session_meta m ON m.hash=s.hash JOIN auth_users u ON u.id=s.user_id WHERE s.hash=? AND s.user_id=? AND s.expires>? AND m.authenticated_at>? AND m.origin=? AND m.auth_version=u.auth_version AND u.active=1').bind(await hash(token),uid,Date.now(),Date.now()-300000,new URL(req.url).origin).first():null;
 if(!row)throw Object.assign(Error('Bitte unter Konto erneut mit deinem Passkey anmelden und die Aktion innerhalb von fünf Minuten wiederholen.'),{status:428});
}
function sessionDevice(req){
 const ua=req.headers.get('user-agent')||'';
 const platform=/iPhone/i.test(ua)?'iPhone':/iPad/i.test(ua)?'iPad':/Macintosh|Mac OS X/i.test(ua)?'Mac':/Android/i.test(ua)?'Android':/Windows/i.test(ua)?'Windows':/Linux/i.test(ua)?'Linux':'Unbekanntes Gerät';
 const browser=/Edg\//i.test(ua)?'Edge':/CriOS/i.test(ua)?'Chrome':/FxiOS/i.test(ua)?'Firefox':/Firefox/i.test(ua)?'Firefox':/OPR\//i.test(ua)?'Opera':/Chrome/i.test(ua)?'Chrome':/Safari/i.test(ua)?'Safari':'Browser';
 return (platform+' · '+browser).slice(0,80);
}
async function session(env,req,uid,credentialID,version){
 const role=(await env.DB.prepare('SELECT role FROM auth_users WHERE id=?').bind(uid).first())?.role;
 const token=random(),stamp=Date.now(),hours=Math.min((await accountSettings(env)).settings.sessionHours,role==='visitor'?24:1);
 const tokenHash=await hash(token);
 const saved=await env.DB.batch([
  env.DB.prepare('INSERT INTO auth_sessions (hash,user_id,expires) SELECT ?,id,? FROM auth_users WHERE id=? AND active=1 AND auth_version=? AND EXISTS(SELECT 1 FROM auth_credentials WHERE id=? AND user_id=auth_users.id)').bind(tokenHash,stamp+hours*3600000,uid,version,credentialID),
  env.DB.prepare('INSERT INTO auth_session_meta (hash,auth_version,authenticated_at,origin,device) SELECT s.hash,u.auth_version,?,?,? FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id WHERE s.hash=?').bind(stamp,new URL(req.url).origin,sessionDevice(req),tokenHash),
 ]);
 if(!saved[0]?.meta?.changes||!saved[1]?.meta?.changes)throw Object.assign(Error('Zugang wurde zwischenzeitlich geändert. Bitte erneut anmelden.'),{status:401});
 await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=? AND hash NOT IN (SELECT s.hash FROM auth_sessions s JOIN auth_session_meta m ON m.hash=s.hash WHERE s.user_id=? ORDER BY m.authenticated_at DESC LIMIT 12)').bind(uid,uid).run();
 const old=cookie(req,SESSION);if(/^[a-f0-9]{64}$/.test(old))await env.DB.prepare('DELETE FROM auth_sessions WHERE hash=? AND user_id=?').bind(await hash(old),uid).run();
 return [setCookie(SESSION,token,hours*3600),setCookie(CHALLENGE,'',0)];
}
// MARK: Only public session references leave the server; never bearer tokens or token hashes.
async function sessionList(req,env,uid){
 const current=await hash(cookie(req,SESSION));
 const rows=(await env.DB.prepare('SELECT s.hash,s.expires,m.authenticated_at,m.origin,m.device FROM auth_sessions s JOIN auth_session_meta m ON m.hash=s.hash JOIN auth_users u ON u.id=s.user_id WHERE s.user_id=? AND s.expires>? AND m.auth_version=u.auth_version ORDER BY m.authenticated_at DESC').bind(uid,Date.now()).all()).results;
 return Promise.all(rows.map(async r=>({id:await hash('session-reference:'+r.hash),current:r.hash===current,createdAt:r.authenticated_at,expiresAt:r.expires,origin:r.origin,device:r.device||'Unbekanntes Gerät'})));
}
async function ownedSession(env,uid,id){
 if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))return null;
 const rows=(await env.DB.prepare('SELECT hash FROM auth_sessions WHERE user_id=? AND expires>?').bind(uid,Date.now()).all()).results;
 for(const r of rows)if(await hash('session-reference:'+r.hash)===id)return r.hash;
 return null;
}
// MARK: Short-lived WebAuthn recovery using a single, origin-bound offline card
async function recoveryRoute(req, env, path, uid, body, origin, rpID, audit) {
 const db=env.DB, invalid=()=>reply({error:'Der Wiederherstellungscode ist ungültig oder wurde bereits verwendet.'},400);
 if(path==='/api/auth/recovery/issue'){
  if(!uid.startsWith('pk:'))return reply({error:'Bitte zuerst mit deinem Passkey anmelden.'},401);
  await requireFresh(req,env);
  const code=random().slice(0,40).toUpperCase();
  const digest=await hash('snow-recovery:'+origin+':'+code);
  const saved=await db.prepare("INSERT INTO snow_recovery_cards(user_id,origin,digest,issued_at) SELECT id,?,?,? FROM auth_users WHERE id=? AND role='visitor' AND active=1 ON CONFLICT(user_id,origin) DO UPDATE SET digest=excluded.digest,issued_at=excluded.issued_at").bind(origin,digest,Date.now(),uid).run();
  if(!saved.meta.changes)return reply({error:'Für dieses Konto ist ein weiterer Passkey zur Wiederherstellung erforderlich.'},403);
  await securityEvent(env,uid,'recovery-issued');
  return reply({code:code.match(/.{5}/g).join('-'),origin});
 }
 if(uid.startsWith('pk:'))return reply({error:'Bitte zuerst abmelden.'},409);
 if(path==='/api/auth/recovery/options'){
  if(!await rateLimit(req,env,'register'))return reply({error:'Zu viele Versuche. Bitte später erneut versuchen.'},429);
  const code=String(body.code||'').replace(/[\s-]/g,'').toUpperCase();
  if(!/^[0-9A-F]{40}$/.test(code))return invalid();
  const findCard=async cardOrigin=>{
   const digest=await hash('snow-recovery:'+cardOrigin+':'+code);
   const user=await db.prepare("SELECT u.id,u.name,u.auth_version FROM auth_users u JOIN snow_recovery_cards r ON r.user_id=u.id WHERE r.digest=? AND r.origin=? AND u.role='visitor' AND u.active=1").bind(digest,cardOrigin).first();
   return {user,digest,cardOrigin};
  };
  let card=await findCard(origin);
  const previous=previousOrigin(origin);
  if(!card.user&&previous)card=await findCard(previous);
  const {user,digest,cardOrigin}=card;
  if(!user)return invalid();
  const creds=(await db.prepare('SELECT id,transports FROM auth_credentials WHERE user_id=?').bind(user.id).all()).results;
  if(creds.length>=10)return reply({error:'Maximal zehn Passkeys pro Konto.'},409);
  const options=await generateRegistrationOptions({rpName:'SnowDesktop',rpID,userID:new TextEncoder().encode(user.id),userName:user.name+' · '+user.id.slice(-8),userDisplayName:user.name,attestationType:'none',supportedAlgorithmIDs:[-7,-257],authenticatorSelection:{residentKey:'required',userVerification:'required'},excludeCredentials:creds.map(c=>({id:c.id,transports:JSON.parse(c.transports)}))});
  return challenge(req,env,options,'recover',{id:user.id,version:user.auth_version,digest,cardOrigin,origin,rpID});
 }
 if(path!=='/api/auth/recovery/verify')return reply({error:'Nicht gefunden.'},404);
 const c=await consume(req,env,'recover');if(!c)return invalid();
 const d=JSON.parse(c.document);if(d.origin!==origin||d.rpID!==rpID)return invalid();
 let verified;
 try{verified=await verifyRegistrationResponse({response:body,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,supportedAlgorithmIDs:[-7,-257]});}catch{return reply({error:'Passkey konnte nicht geprüft werden. Bitte neu beginnen.'},400);}
 if(!verified.verified||!verified.registrationInfo)return invalid();
 const key=verified.registrationInfo.credential,claim=random();
 const claimed='EXISTS(SELECT 1 FROM snow_recovery_cards WHERE user_id=? AND origin=? AND digest=?)';
 const cardOrigin=d.cardOrigin||origin;
 const claimArgs=[d.id,cardOrigin,claim];
 let result;
 try{
  result=await db.batch([
   db.prepare("UPDATE snow_recovery_cards SET digest=? WHERE user_id=? AND origin=? AND digest=? AND EXISTS(SELECT 1 FROM auth_users WHERE id=? AND active=1 AND role='visitor' AND auth_version=?) AND (SELECT COUNT(*) FROM auth_credentials WHERE user_id=?)<10").bind(claim,d.id,cardOrigin,d.digest,d.id,d.version,d.id),
   db.prepare('INSERT INTO auth_credentials(id,user_id,public_key,counter,transports,created_at) SELECT ?,?,?,?,?,? WHERE '+claimed).bind(key.id,d.id,b64(key.publicKey),key.counter,JSON.stringify(key.transports||[]),now(),...claimArgs),
   db.prepare('UPDATE auth_users SET auth_version=auth_version+1 WHERE id=? AND '+claimed).bind(d.id,...claimArgs),
   db.prepare('DELETE FROM auth_sessions WHERE user_id=? AND '+claimed).bind(d.id,...claimArgs),
   db.prepare('DELETE FROM snow_recovery_cards WHERE user_id=? AND origin=? AND digest=?').bind(...claimArgs)
  ]);
 }catch{return reply({error:'Passkey bereits registriert oder Konto zwischenzeitlich geändert. Bitte neu beginnen.'},409);}
 if(!result[0].meta.changes)return invalid();
 await securityEvent(env,d.id,'account-recovered');await audit(env,d.id,'account-recovered',{});
 return reply({ok:true},200,await session(env,req,d.id,key.id,d.version+1));
}

export async function passkeyRoute(req,env,permissions,readBody,audit){const url=new URL(req.url),path=url.pathname,uid=req.headers.get('oai-authenticated-user-id')||'';
 if(!path.startsWith('/api/auth/')&&path!=='/api/editor/passkeys')return null;
 if(path==='/api/auth/account'||path.endsWith('/options'))await cleanupAuth(env);
 if(req.headers.get('sec-fetch-site')==='cross-site')return reply({error:'Seitenübergreifende Kontoanfragen sind nicht erlaubt.'},403);
 if(path==='/api/auth/account'&&req.method==='GET'){await ensureAccountProfile(env,uid);const user=uid.startsWith('pk:')?await env.DB.prepare('SELECT id,name,role,active,created_at,updated_at,name_changed_at FROM auth_users WHERE id=?').bind(uid).first():null;const credentials=user?(await env.DB.prepare('SELECT c.id,c.created_at,c.last_used_at,l.label FROM auth_credentials c LEFT JOIN snow_credential_labels l ON l.credential_id=c.id AND l.user_id=c.user_id WHERE c.user_id=?').bind(uid).all()).results:[];const domains=await domainState(env);const current=new URL(req.url).origin;const sessions=user?await sessionList(req,env,uid):[];const securityEvents=user?(await env.DB.prepare('SELECT e.id,e.action,e.created_at,CASE WHEN e.id<=COALESCE(r.through_id,-1) THEN 1 ELSE 0 END AS seen FROM auth_security_events e LEFT JOIN snow_security_read r ON r.user_id=e.user_id WHERE e.user_id=? ORDER BY e.id DESC LIMIT 100').bind(uid).all()).results:[];const card=user&&await env.DB.prepare('SELECT 1 ok FROM snow_recovery_cards WHERE user_id=? AND origin=?').bind(uid,current).first();return reply({user,credentials,sessions,securityEvents:securityEvents.map(({seen,...e})=>({...e,read:!!seen})),recovery:{configured:!!card,origin:current},idleMinutes:idleMinutes(user?.role||'visitor'),settings:(await accountSettings(env)).settings,nameChangeAvailableAt:user?.name_changed_at?user.name_changed_at+30*86400000:0,primaryOrigin:domains.primaryOrigin,rpID:env.SNOW_LOCAL_PASSKEYS==='1'?new URL(current).hostname:domains.rpID,localPasskeys:env.SNOW_LOCAL_PASSKEYS==='1',trustedOrigin:current===domains.primaryOrigin||domains.domains.some(d=>d.origin===current&&d.verified_at),platformSignedIn:!!uid&&!uid.startsWith('pk:'),owner:permissions.owner});}
 if(path==='/api/editor/passkeys'&&req.method==='GET'){if(!permissions.owner)return reply({error:'Nur der Eigentümer verwaltet Zugänge.'},403);return reply({users:(await env.DB.prepare('SELECT id,name,role,active,created_at,approved_by FROM auth_users ORDER BY created_at DESC LIMIT 300').all()).results});}
 if(req.method!=='POST')return reply({error:'Methode nicht erlaubt.'},405);
 if(req.headers.get('origin')!==url.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Ungültige Anfrage.'},403);
 const body=await readBody(req,40000);
 if(path==='/api/auth/logout'){const t=cookie(req,SESSION);if(t)await env.DB.prepare('DELETE FROM auth_sessions WHERE hash=?').bind(await hash(t)).run();if(uid.startsWith('pk:'))await securityEvent(env,uid,'logout');return reply({ok:true},200,[setCookie(SESSION,'',0)]);}
 if(path==='/api/auth/logout-all'){
  if(uid.startsWith('pk:')){await securityEvent(env,uid,'logout-all');await env.DB.batch([env.DB.prepare('UPDATE auth_users SET auth_version=auth_version+1 WHERE id=?').bind(uid),env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(uid)]);}
  return reply({ok:true},200,[setCookie(SESSION,'',0),setCookie(CHALLENGE,'',0)]);
 }
 if(path==='/api/auth/credential/revoke'){
  if(!uid.startsWith('pk:'))return reply({error:'Passkey-Anmeldung erforderlich.'},403);
  await requireFresh(req,env);
  const removed=await env.DB.batch([
   env.DB.prepare('UPDATE auth_users SET auth_version=auth_version+1 WHERE id=? AND EXISTS(SELECT 1 FROM auth_credentials WHERE id=? AND user_id=?) AND (SELECT COUNT(*) FROM auth_credentials WHERE user_id=?)>1').bind(uid,String(body.id),uid,uid),
   env.DB.prepare('DELETE FROM auth_credentials WHERE id=? AND user_id=? AND (SELECT COUNT(*) FROM auth_credentials WHERE user_id=?)>1').bind(String(body.id),uid,uid),
   env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=? AND hash IN (SELECT m.hash FROM auth_session_meta m JOIN auth_users u ON u.id=? WHERE m.auth_version<>u.auth_version)').bind(uid,uid),
  ]);
  if(!removed[1].meta.changes)return reply({error:'Passkey nicht gefunden oder letzter Zugang. Zuerst einen zweiten Passkey hinzufügen.'},400);
  await env.DB.prepare('DELETE FROM snow_credential_labels WHERE credential_id=? AND user_id=?').bind(String(body.id),uid).run();
  await securityEvent(env,uid,'passkey-revoked');await audit(env,uid,'passkey-revoked',{});return reply({ok:true},200,[setCookie(SESSION,'',0)]);
 }
 if(path==='/api/editor/passkeys'){
  if(!permissions.owner)return reply({error:'Nur der Eigentümer verwaltet Zugänge.'},403);
  await requireFresh(req,env);
  if(!['visitor','editor','publisher'].includes(body.role)||typeof body.id!=='string'||('active' in body&&typeof body.active!=='boolean'))return reply({error:'Ungültige Rechte.'},400);
  const changed=await env.DB.batch([
   env.DB.prepare("UPDATE auth_users SET role=?,active=?,approved_by=?,updated_at=?,auth_version=auth_version+1 WHERE id=? AND role<>'owner'").bind(body.role,body.active===false?0:1,uid,now(),body.id),
   env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM auth_users WHERE id=? AND role<>?)').bind(body.id,body.id,'owner')
  ]);
  if(!changed[0].meta.changes)return reply({error:'Konto nicht gefunden oder Eigentümerzugang.'},403);
  await audit(env,uid,'passkey-access-changed',{id:body.id,role:body.role,active:body.active!==false});return reply({ok:true});
 }
 // Account controls are strictly scoped to the authenticated account.
 if(['/api/auth/profile','/api/auth/session/revoke','/api/auth/export','/api/auth/delete'].includes(path)){
  if(!uid.startsWith('pk:'))return reply({error:'Bitte zuerst mit deinem Passkey anmelden.'},401);
  await requireFresh(req,env);
  const user=await env.DB.prepare('SELECT id,name,role,active,created_at,updated_at,name_changed_at FROM auth_users WHERE id=? AND active=1').bind(uid).first();
  if(!user)return reply({error:'Konto nicht verfügbar.'},401);
  if(path==='/api/auth/profile'){
   if(!validName(body.name))return reply({error:'Bitte einen Fantasienamen mit 2–60 Zeichen eingeben.'},400);
   if(body.name.trim()===user.name)return reply({ok:true});
   let changed;try{changed=await env.DB.batch([
    env.DB.prepare('UPDATE auth_users SET name=?,updated_at=?,name_changed_at=? WHERE id=? AND (name_changed_at=0 OR name_changed_at<=?) AND NOT EXISTS(SELECT 1 FROM forum_profiles WHERE handle=? COLLATE NOCASE AND user_id<>?) AND NOT EXISTS(SELECT 1 FROM auth_users WHERE name=? COLLATE NOCASE AND id<>?)').bind(body.name.trim(),now(),Date.now(),uid,Date.now()-30*86400000,body.name.trim(),uid,body.name.trim(),uid),
    env.DB.prepare('UPDATE forum_profiles SET handle=(SELECT name FROM auth_users WHERE id=?) WHERE user_id=?').bind(uid,uid)
   ]);}catch{return reply({error:'Dieser Name ist bereits vergeben.'},409);}
   if(!changed[0].meta.changes)return reply({error:user.name_changed_at>Date.now()-30*86400000?'Dein Name ist nur alle 30 Tage änderbar.':'Dieser Name ist bereits vergeben.'},409);return reply({ok:true});
  }
  if(path==='/api/auth/session/revoke'){
   const target=await ownedSession(env,uid,body.id);if(!target)return reply({error:'Sitzung nicht gefunden oder bereits abgelaufen.'},404);
   await env.DB.prepare('DELETE FROM auth_sessions WHERE hash=? AND user_id=?').bind(target,uid).run();
   await securityEvent(env,uid,'session-revoked');
   return reply({ok:true},200,target===await hash(cookie(req,SESSION))?[setCookie(SESSION,'',0)]:[]);
  }
  if(path==='/api/auth/export'){
   const rows=async(sql)=>(await env.DB.prepare(sql).bind(uid).all()).results;
   return reply({format:'snow-account-export-v1',exportedAt:now(),account:user,
    passkeys:await rows('SELECT id,public_key,counter,transports,created_at,last_used_at FROM auth_credentials WHERE user_id=?'),
    sessions:await sessionList(req,env,uid),
    collection:await rows('SELECT id,device_family,model,nickname,purchase_year,notes,image_url,visibility,created_at,updated_at FROM apple_collection_items WHERE user_id=?'),devices:await rows('SELECT credential_id,label FROM snow_credential_labels WHERE user_id=?'),recoveryCards:await rows('SELECT origin,issued_at FROM snow_recovery_cards WHERE user_id=?'),relationships:(await env.DB.prepare('SELECT user_low,user_high,requested_by,state,created_at FROM community_friends WHERE user_low=? OR user_high=?').bind(uid,uid).all()).results,groups:await rows('SELECT group_name,created_at FROM community_memberships WHERE user_id=?'),messages:(await env.DB.prepare('SELECT id,sender,recipient,body,created_at FROM community_messages WHERE sender=? OR recipient=?').bind(uid,uid).all()).results,
    community:{moderatorPermissions:await rows('SELECT permissions,updated_at FROM forum_moderators WHERE user_id=?'),sanctions:await rows('SELECT until_ms,reason,updated_at FROM forum_sanctions WHERE user_id=?'),moderationEvents:await rows("SELECT action,reason,created_at FROM forum_moderation_log WHERE target=?"),profile:await env.DB.prepare('SELECT handle,created_at FROM forum_profiles WHERE user_id=?').bind(uid).first(),posts:await rows('SELECT id,parent_id,title,body,category,tags,image,hidden,created_at,updated_at FROM forum_posts WHERE user_id=?'),votes:await rows('SELECT post_id FROM forum_votes WHERE user_id=?'),follows:await rows('SELECT post_id FROM forum_follows WHERE user_id=?'),reports:await rows('SELECT post_id,reason,created_at FROM forum_reports WHERE user_id=?')},
    authenticationEvents:await rows('SELECT created_at,action FROM auth_security_events WHERE user_id=?'),securityEvents:await rows('SELECT created_at,action,detail FROM site_audit WHERE actor=?')});
  }
  if(user.role!=='visitor')return reply({error:'Konten mit Entwickler- oder Eigentümerrechten können hier nicht gelöscht werden. Entwicklerrechte müssen zuerst vom Eigentümer entzogen werden; der Eigentümerzugang bleibt geschützt.'},409);
  if(body.confirmation!=='KONTO LÖSCHEN')return reply({error:'Bitte die Löschung mit KONTO LÖSCHEN bestätigen.'},400);
  const tombstone='deleted:'+crypto.randomUUID(),stamp=now();
  // One transaction invalidates all access and removes the user's stored community content.
  await env.DB.batch([
   env.DB.prepare('UPDATE auth_users SET active=0,auth_version=auth_version+1 WHERE id=?').bind(uid),
   env.DB.prepare('DELETE FROM auth_session_activity WHERE hash IN (SELECT hash FROM auth_sessions WHERE user_id=?)').bind(uid),
   env.DB.prepare('DELETE FROM auth_session_meta WHERE hash IN (SELECT hash FROM auth_sessions WHERE user_id=?)').bind(uid),
   env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(uid),
   env.DB.prepare('DELETE FROM auth_credentials WHERE user_id=?').bind(uid),
   ...['snow_recovery_cards','snow_credential_labels','snow_security_read','community_memberships','apple_collection_items'].map(table=>env.DB.prepare('DELETE FROM '+table+' WHERE user_id=?').bind(uid)),
   env.DB.prepare('DELETE FROM community_friends WHERE user_low=? OR user_high=?').bind(uid,uid),
   env.DB.prepare('DELETE FROM community_messages WHERE sender=? OR recipient=?').bind(uid,uid),
   env.DB.prepare('DELETE FROM community_notifications WHERE user_id=? OR actor=?').bind(uid,uid),
   env.DB.prepare("DELETE FROM auth_challenges WHERE json_extract(document,'$.id')=?").bind(uid),
   env.DB.prepare('DELETE FROM native_app_tokens WHERE user_id=?').bind(uid),
   ...['forum_votes','forum_follows','forum_reports'].map(table=>env.DB.prepare('DELETE FROM '+table+' WHERE user_id=? OR post_id IN (SELECT id FROM forum_posts WHERE user_id=?)').bind(uid,uid)),
   env.DB.prepare("INSERT INTO forum_profiles (user_id,handle,created_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM forum_posts WHERE user_id=?)").bind(tombstone,'Entfernt-'+crypto.randomUUID().slice(0,12),stamp,uid),
   env.DB.prepare('UPDATE forum_posts SET accepted_id=NULL WHERE accepted_id IN (SELECT id FROM forum_posts WHERE user_id=?)').bind(uid),
   env.DB.prepare("UPDATE forum_posts SET user_id=?,title='[Entfernt]',body='[Inhalt vom Verfasser entfernt]',image='',tags='',hidden=1,updated_at=? WHERE user_id=?").bind(tombstone,stamp,uid),
   env.DB.prepare('DELETE FROM forum_profiles WHERE user_id=?').bind(uid),
   env.DB.prepare('DELETE FROM site_audit WHERE actor=? OR instr(detail,?)>0').bind(uid,uid),
   env.DB.prepare('DELETE FROM site_team WHERE user_id=?').bind(uid),
   env.DB.prepare("UPDATE site_versions SET author_id='deleted-account' WHERE author_id=?").bind(uid),
   env.DB.prepare("UPDATE site_source_versions SET author_id='deleted-account' WHERE author_id=?").bind(uid),
   env.DB.prepare('DELETE FROM forum_moderators WHERE user_id=?').bind(uid),
   env.DB.prepare('DELETE FROM forum_sanctions WHERE user_id=?').bind(uid),
   env.DB.prepare("UPDATE forum_moderation_log SET actor=CASE WHEN actor=? THEN 'deleted-account' ELSE actor END,target=CASE WHEN target=? THEN 'deleted-account' ELSE target END,reason='' WHERE actor=? OR target=?").bind(uid,uid,uid,uid),
   env.DB.prepare('DELETE FROM auth_security_events WHERE user_id=?').bind(uid),
   env.DB.prepare('DELETE FROM auth_users WHERE id=?').bind(uid),
  ]);
  return reply({ok:true},200,[setCookie(SESSION,'',0),setCookie(CHALLENGE,'',0)]);
 }
 if(path==='/api/auth/security/read'||path==='/api/auth/credential/name'){
  if(!uid.startsWith('pk:'))return reply({error:'Bitte zuerst mit deinem Passkey anmelden.'},401);
  if(path==='/api/auth/security/read'){
   if(!Number.isSafeInteger(body.throughId)||body.throughId<0)return reply({error:'Ungültiger Wert.'},400);
   await env.DB.prepare('INSERT INTO snow_security_read(user_id,through_id) SELECT user_id,id FROM auth_security_events WHERE user_id=? AND id=? ON CONFLICT(user_id) DO UPDATE SET through_id=excluded.through_id WHERE snow_security_read.through_id<excluded.through_id').bind(uid,body.throughId).run();
   return reply({ok:true});
  }
  await requireFresh(req,env);
  const label=typeof body.label==='string'?body.label.trim():'';
  if(!label||label.length>48||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(label))return reply({error:'Bitte einen Gerätenamen mit 1–48 Zeichen eingeben.'},400);
  const result=await env.DB.prepare('INSERT INTO snow_credential_labels(credential_id,user_id,label) SELECT id,user_id,? FROM auth_credentials WHERE id=? AND user_id=? ON CONFLICT(credential_id) DO UPDATE SET label=excluded.label').bind(label,String(body.id),uid).run();
  if(!result.meta.changes)return reply({error:'Passkey nicht gefunden.'},404);
  return reply({ok:true});
 }
 const isLogin=path==='/api/auth/login/options'||path==='/api/auth/login/verify';
 const {rpID,origin}=await passkeyContext(req,env,{related:isLogin?body.related:false});
 if(path.startsWith('/api/auth/recovery/'))return recoveryRoute(req,env,path,uid,body,origin,rpID,audit);
 if(path==='/api/auth/register/options'){
  if(!uid.startsWith('pk:')&&!(await accountSettings(env)).settings.registrationEnabled&&!permissions.owner)return reply({error:'Neue Registrierungen sind derzeit geschlossen.'},403);
  if(!await rateLimit(req,env,'register'))return reply({error:'Zu viele Versuche. Bitte später erneut versuchen.'},429);
  if(uid.startsWith('pk:'))await requireFresh(req,env);
  const existing=uid.startsWith('pk:')?await env.DB.prepare('SELECT * FROM auth_users WHERE id=? AND active=1').bind(uid).first():null;
  const name=existing?.name||generatedName();if(!validName(name))return reply({error:'Bitte einen Anzeigenamen mit 2–60 Zeichen eingeben.'},400);
  const id=existing?.id||'pk:'+crypto.randomUUID();const role=existing?.role||(permissions.owner?'owner':'visitor');const creds=existing?(await env.DB.prepare('SELECT id,transports FROM auth_credentials WHERE user_id=?').bind(id).all()).results:[];if(creds.length>=10)return reply({error:'Maximal zehn Passkeys pro Konto.'},400);
  const options=await generateRegistrationOptions({rpName:'SnowDesktop',rpID,userID:new TextEncoder().encode(id),userName:name+' · '+id.slice(-8),userDisplayName:name,attestationType:'none',supportedAlgorithmIDs:[-7,-257],authenticatorSelection:{residentKey:'required',userVerification:'required'},excludeCredentials:creds.map(c=>({id:c.id,transports:JSON.parse(c.transports)}))});
  return challenge(req,env,options,'register',{id,name,role,existing:!!existing,bootstrapOwner:role==='owner'&&!existing?uid:null,authVersion:existing?.auth_version||0,rpID,origin});
 }
 if(path==='/api/auth/register/verify'){
  const c=await consume(req,env,'register');if(!c)return reply({error:'Anmeldung abgelaufen. Bitte neu beginnen.'},400);const d=JSON.parse(c.document);if(d.origin!==origin||d.rpID!==rpID)return reply({error:'Anmeldedomain hat sich geändert. Bitte neu beginnen.'},400);
  if(d.existing&&uid!==d.id||d.bootstrapOwner&&(!permissions.owner||uid!==d.bootstrapOwner))return reply({error:'Berechtigung hat sich geändert.'},403);
  if(d.existing)await requireFresh(req,env);
  let verified;try{verified=await verifyRegistrationResponse({response:body,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,supportedAlgorithmIDs:[-7,-257]});}catch{return reply({error:'Passkey konnte nicht geprüft werden. Bitte neu beginnen.'},400);}
  if(!verified.verified||!verified.registrationInfo)return reply({error:'Passkey nicht bestätigt.'},400);
  if(!d.existing&&!(await accountSettings(env)).settings.registrationEnabled&&!permissions.owner)return reply({error:'Neue Registrierungen sind derzeit geschlossen.'},403);
  const credential=verified.registrationInfo.credential;
  const statements=[];
  if(!d.existing)statements.push(env.DB.prepare('INSERT INTO auth_users (id,name,role,active,created_at,approved_by,updated_at) VALUES (?,?,?,1,?,?,?)').bind(d.id,d.name,d.role,now(),d.bootstrapOwner,now()));
  statements.push(env.DB.prepare('INSERT INTO auth_credentials (id,user_id,public_key,counter,transports,created_at) SELECT ?,id,?,?,?,? FROM auth_users WHERE id=? AND active=1 AND auth_version=? AND (SELECT COUNT(*) FROM auth_credentials WHERE user_id=?)<10').bind(credential.id,b64(credential.publicKey),credential.counter,JSON.stringify(credential.transports||[]),now(),d.id,d.authVersion,d.id));
  if(!d.existing)statements.push(env.DB.prepare('INSERT INTO forum_profiles (user_id,handle,created_at) VALUES (?,?,?)').bind(d.id,d.name,now()));
  let saved;try{saved=await env.DB.batch(statements);}catch{return reply({error:'Passkey bereits registriert oder Konto zwischenzeitlich geändert. Bitte neu beginnen.'},409);}
  if(!saved[d.existing?0:1]?.meta?.changes)return reply({error:'Zugang geändert oder bereits zehn Passkeys vorhanden.'},409);
  await securityEvent(env,d.id,d.existing?'passkey-added':'account-created');await audit(env,d.id,'passkey-registered',{role:d.role,additional:d.existing});return reply({ok:true,id:d.id,role:d.role},200,await session(env,req,d.id,credential.id,d.authVersion));
 }
 if(path==='/api/auth/login/options'){
  if(!await rateLimit(req,env,'login'))return reply({error:'Zu viele Versuche. Bitte später erneut versuchen.'},429);
  const expectedUser=body.reauth===true&&uid.startsWith('pk:')?uid:null;
  if(body.reauth===true&&!expectedUser)return reply({error:'Bitte zuerst anmelden.'},401);
  const credentials=expectedUser?(await env.DB.prepare('SELECT id,transports FROM auth_credentials WHERE user_id=?').bind(expectedUser).all()).results:[];
  return challenge(req,env,await generateAuthenticationOptions({rpID,userVerification:'required',...(expectedUser?{allowCredentials:credentials.map(c=>({id:c.id,transports:JSON.parse(c.transports)}))}:{})}),'login',{rpID,origin,expectedUser});
 }
 if(path==='/api/auth/login/verify'){
  const c=await consume(req,env,'login');if(!c)return reply({error:'Anmeldung abgelaufen. Bitte neu beginnen.'},400);const challengeData=JSON.parse(c.document);if(challengeData.origin!==origin||challengeData.rpID!==rpID)return reply({error:'Anmeldedomain hat sich geändert.'},400);const credential=await env.DB.prepare('SELECT c.*,u.active,u.auth_version FROM auth_credentials c JOIN auth_users u ON u.id=c.user_id WHERE c.id=?').bind(String(body.id)).first();if(body.response?.userHandle&&body.response.userHandle!==b64(new TextEncoder().encode(credential?.user_id||'')))return reply({error:'Passkey-Prüfung fehlgeschlagen.'},401);if(!credential?.active||(challengeData.expectedUser&&(credential.user_id!==challengeData.expectedUser||uid!==challengeData.expectedUser)))return reply({error:'Passkey unbekannt oder Konto gesperrt.'},401);
  let result;try{result=await verifyAuthenticationResponse({response:body,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,credential:{id:credential.id,publicKey:bytes(credential.public_key),counter:credential.counter,transports:JSON.parse(credential.transports)}});}catch{return reply({error:'Passkey-Prüfung fehlgeschlagen.'},401);}
  if(!result.verified)return reply({error:'Anmeldung nicht bestätigt.'},401);
  const updated=await env.DB.prepare('UPDATE auth_credentials SET counter=?,last_used_at=? WHERE id=? AND counter=?').bind(result.authenticationInfo.newCounter,now(),credential.id,credential.counter).run();if(!updated.meta.changes)return reply({error:'Passkey wurde zwischenzeitlich verwendet oder entfernt. Bitte erneut anmelden.'},409);
  const cookies=await session(env,req,credential.user_id,credential.id,credential.auth_version);await securityEvent(env,credential.user_id,challengeData.expectedUser?'reauthenticated':'login');return reply({ok:true,id:credential.user_id},200,cookies);
 }
 return reply({error:'Nicht gefunden.'},404);
}
