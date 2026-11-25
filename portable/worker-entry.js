import worker from '../worker/index.js';
import {createRemoteJWKSet,jwtVerify} from 'jose';
// MARK: External hosting must never trust user-supplied Sites identity headers.
let cachedIssuer,keys;
export async function verifiedExternalRequest(req,env){
 const headers=new Headers(req.headers);for(const key of [...headers.keys()])if(key.startsWith('oai-authenticated-'))headers.delete(key);
 const issuer=env.CF_ACCESS_ISSUER,audience=env.CF_ACCESS_AUD;
 if(issuer&&audience){
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer))throw Error('Invalid Cloudflare Access issuer.');
  const cookie=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('CF_Authorization='))?.slice(17);
  const token=req.headers.get('Cf-Access-Jwt-Assertion')||cookie;
  if(token){try{
   if(cachedIssuer!==issuer){keys=createRemoteJWKSet(new URL(issuer+'/cdn-cgi/access/certs'));cachedIssuer=issuer}
   const {payload}=await jwtVerify(token,keys,{issuer,audience,algorithms:['RS256'],requiredClaims:['exp','iat','sub','email']});
   if(typeof payload.email==='string'&&typeof payload.sub==='string'){headers.set('oai-authenticated-user-id','cf-access:'+payload.sub);headers.set('oai-authenticated-user-email',payload.email)}
  }catch{/* Invalid or expired sessions remain anonymous. */}}
 }
 return new Request(req,{headers});
}
export default {
 async fetch(req,env,ctx){
  const path=new URL(req.url).pathname;
  if(path==='/signout-with-chatgpt')return Response.redirect(new URL('/cdn-cgi/access/logout',req.url),302);
  if(path==='/signin-with-chatgpt')return Response.redirect(new URL('/editor',req.url),302);
  const authenticated=await verifiedExternalRequest(req,env);
  if(['/editor','/editor/','/editor.html'].includes(path)&&!authenticated.headers.has('oai-authenticated-user-id')){
   return new Response('Der Entwicklerbereich benötigt eine gültige Cloudflare-Access-Anmeldung. Schütze /editor* und /api/editor/* in deiner Access-Anwendung und konfiguriere CF_ACCESS_ISSUER und CF_ACCESS_AUD. Die öffentliche Website bleibt ohne Anmeldung erreichbar.',{status:403,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  }
  return worker.fetch(authenticated,{...env,AUTH_MODE:'cloudflare-access'},ctx);
 },
 scheduled:worker.scheduled
};
