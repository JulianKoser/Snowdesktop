import {WORK_ORIGIN, VERCEL_ORIGIN, FORMER_WORK_ORIGIN, FORMER_VERCEL_ORIGIN, canonicalOrigin} from '../portable/site-origins.js';
// MARK: Explicit related-origin enrollment; an app URL never grants passkey trust.
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
export function httpsOrigin(value){
 if(typeof value!=='string'||value.length>2048)throw Error('Bitte eine öffentliche HTTPS-Adresse ohne Pfad, Zugangsdaten oder Parameter eingeben.');
 const u=new URL(value),host=u.hostname;
 if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!['','/'].includes(u.pathname)||u.port||!host.includes('.')||/^[\d.]+$/.test(host)||host.includes(':')||host.endsWith('.')||/(^|\.)(localhost|local|internal|invalid|test)$/.test(host))throw Error('Bitte eine öffentliche HTTPS-Domain ohne Port oder Pfad eingeben.');
 return u.origin;
}
export async function domainState(env){
 const row=await env.DB.prepare('SELECT primary_origin FROM auth_policy WHERE id=1').first();
 if(!row)throw Error('Anmeldedomain nicht eingerichtet.');
 const primaryOrigin=canonicalOrigin(row.primary_origin);
 const domains=(await env.DB.prepare('SELECT origin,verified_at,expires FROM auth_domains ORDER BY origin').all()).results.filter(entry=>canonicalOrigin(entry.origin)===entry.origin);
 if(env.SNOW_TRUSTED_REPLICA_ORIGIN){const trusted=canonicalOrigin(httpsOrigin(env.SNOW_TRUSTED_REPLICA_ORIGIN));if(!domains.some(d=>d.origin===trusted))domains.push({origin:trusted,verified_at:'deployment-configuration',expires:null});}
 return {primaryOrigin,rpID:new URL(primaryOrigin).hostname,domains};
}
export async function passkeyContext(req,env,{related=false}={}){
 const state=await domainState(env),origin=new URL(req.url).origin;
 if(origin!==state.primaryOrigin&&!state.domains.some(d=>d.origin===origin&&d.verified_at))throw Object.assign(Error('Diese Domain ist noch nicht für Passkeys freigegeben. Bitte die bisherige Anmeldeseite verwenden oder den Domainwechsel bestätigen.'),{status:403});
 const replica=env.SNOW_TRUSTED_REPLICA_ORIGIN?canonicalOrigin(httpsOrigin(env.SNOW_TRUSTED_REPLICA_ORIGIN)):null;
 const relatedOrigin=origin===state.primaryOrigin?replica:state.primaryOrigin;
 if((origin===WORK_ORIGIN||origin===VERCEL_ORIGIN)&&env.SNOW_LOCAL_PASSKEYS==='1'){
   const legacy=related==='former-work'?FORMER_WORK_ORIGIN:related==='former-vercel'?FORMER_VERCEL_ORIGIN:null;
   if(legacy)return {origin,rpID:new URL(legacy).hostname};
 }
 return {origin,rpID:env.SNOW_LOCAL_PASSKEYS==='1'?new URL(related===true&&relatedOrigin?relatedOrigin:origin).hostname:state.rpID};
}
export async function authDomainRoute(req,env,permissions,readBody,audit,requireFresh){
 const u=new URL(req.url),path=u.pathname;
 if(path==='/.well-known/webauthn'){
  if(req.method!=='GET')return json({error:'GET erforderlich.'},405);
  const state=await domainState(env);
  return json({origins:[state.primaryOrigin,...state.domains.filter(d=>d.verified_at).map(d=>d.origin)]});
 }
 const admin=path==='/api/editor/auth-domains',activate=path==='/api/auth/domain/activate';
 if(!admin&&!activate)return null;
 if(admin&&!permissions.owner)return json({error:'Nur der Eigentümer verwaltet Anmeldedomains.'},403);
 if(admin&&req.method==='GET')return json(await domainState(env));
 if(req.method!=='POST')return json({error:'POST erforderlich.'},405);
 if(req.headers.get('origin')!==u.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return json({error:'Ungültige Anfrage.'},403);
 const body=await readBody(req,4000);
 if(activate){
  if(typeof body.token!=='string'||!/^[a-f0-9]{64}$/.test(body.token))return json({error:'Ungültige Domainfreigabe.'},400);
  const changed=await env.DB.prepare('UPDATE auth_domains SET verified_at=?,token_hash=NULL,expires=NULL WHERE origin=? AND token_hash=? AND expires>? AND verified_at IS NULL RETURNING origin').bind(new Date().toISOString(),u.origin,await hash(body.token),Date.now()).first();
  if(!changed)return json({error:'Freigabe abgelaufen, bereits benutzt oder diese Domain ist nicht mit derselben SnowDesktop-Datenbank verbunden.'},400);
  await audit(env,'domain-activation','auth-domain.verified',{origin:u.origin});
  return json({ok:true,origin:u.origin,rpID:(await domainState(env)).rpID});
 }
 await requireFresh(req,env);
 let origin;try{origin=httpsOrigin(body.origin);}catch(e){return json({error:e.message},400);}
 const state=await domainState(env);
 if(origin===state.primaryOrigin)return json({error:'Die ursprüngliche Anmeldedomain bleibt bestehen und wird hier nicht ersetzt.'},400);
 if(body.action==='revoke'){
  await env.DB.batch([
   env.DB.prepare('DELETE FROM auth_domains WHERE origin=?').bind(origin),
   env.DB.prepare('DELETE FROM auth_sessions WHERE hash IN (SELECT hash FROM auth_session_meta WHERE origin=?)').bind(origin),
  ]);
  await audit(env,req.headers.get('oai-authenticated-user-id'),'auth-domain.revoked',{origin});return json({ok:true});
 }
 if(body.action!=='prepare')return json({error:'Ungültige Aktion.'},400);
 if(state.domains.some(d=>d.origin===origin&&d.verified_at))return json({error:'Diese Domain ist bereits freigegeben.'},409);
 await env.DB.prepare('DELETE FROM auth_domains WHERE verified_at IS NULL AND expires<?').bind(Date.now()).run();
 const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join(''),expires=Date.now()+10*60000;
 const changed=await env.DB.prepare('INSERT INTO auth_domains (origin,token_hash,expires,verified_at,created_by) SELECT ?,?,?,NULL,? WHERE (SELECT COUNT(*) FROM auth_domains)<4 OR EXISTS(SELECT 1 FROM auth_domains WHERE origin=?) ON CONFLICT(origin) DO UPDATE SET token_hash=excluded.token_hash,expires=excluded.expires WHERE auth_domains.verified_at IS NULL').bind(origin,await hash(token),expires,req.headers.get('oai-authenticated-user-id'),origin).run();
 if(!changed.meta.changes)return json({error:'Maximal vier zusätzliche Domains. Alte Einträge zuerst entfernen.'},400);
 await audit(env,req.headers.get('oai-authenticated-user-id'),'auth-domain.prepared',{origin});
 return json({primaryOrigin:state.primaryOrigin,rpID:state.rpID,origin,expires,activationURL:origin+'/account#snow-domain-token='+token});
}
