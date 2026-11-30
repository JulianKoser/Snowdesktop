// MARK: Transitional public Vercel site. Authentication stays on the original RP origin.
import snapshots from './public-mirror-data.json' with {type:'json'};
import {WORK_ORIGIN as sourceOrigin} from './site-origins.js';
export {sourceOrigin};
const publicAPIs=new Set(['/api/content','/api/news','/api/forum/session','/api/forum/threads','/api/forum/thread','/api/forum/profile','/api/apple-status']);
const APPLE_STATUS_URL='https://www.apple.com/support/systemstatus/data/system_status_en_US.js';
let appleCache=null,appleCacheAt=0,appleCacheUntil=0,appleInFlight=null;
const appleJson=(data,status=200)=>Response.json(data,{status,headers});
async function appleStatusResponse(fetcher,method){
 if(method==='HEAD'&&appleCache&&Date.now()<appleCacheUntil)return new Response(null,{status:200,headers});
 if(appleCache&&Date.now()<appleCacheUntil)return appleJson(appleCache);
 if(!appleInFlight)appleInFlight=(async()=>{
  const response=await fetcher(APPLE_STATUS_URL,{headers:{Accept:'application/json, text/javascript;q=0.9'},redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Apple status feed unavailable');
  const raw=await response.text();if(raw.length>2000000)throw Error('Apple status feed too large');
  const payload=JSON.parse(raw);if(!Array.isArray(payload?.services))throw Error('Unexpected Apple status schema');
  const active=payload.services.flatMap(service=>{
   const events=Array.isArray(service?.events)?service.events:[];
   const incident=events.find(event=>!['resolved','completed','closed','complete'].includes(String(event?.eventStatus||'').toLowerCase()));
   return incident?[{serviceName:String(service.serviceName||service.name||'Apple service').slice(0,100),eventStatus:String(incident.eventStatus||'ongoing').slice(0,40)}]:[];
  }).slice(0,30);
  const data={active,checkedAt:new Date().toISOString(),source:'Apple System Status'};
  appleCache=data;appleCacheAt=Date.now();appleCacheUntil=appleCacheAt+60000;return data;
 })().finally(()=>{appleInFlight=null});
 try{const data=await appleInFlight;return method==='HEAD'?new Response(null,{status:200,headers}):appleJson(data)}
 catch(error){
  console.error('Apple status feed error:',error?.message||String(error));
  if(appleCache&&Date.now()-appleCacheAt<300000){const stale={...appleCache,stale:true};return method==='HEAD'?new Response(null,{status:200,headers}):appleJson(stale)}
  return method==='HEAD'?new Response(null,{status:503,headers}):appleJson({error:'Apple System Status temporarily unavailable',active:[]},503);
 }
}
const queryKeys=new Set(['lang','colorMode','channel','q','category','filter','page','id','handle','source','limit']);
const accountPaths=new Set(['/account','/account/','/editor','/editor/','/signin-with-chatgpt','/signout-with-chatgpt']);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export async function publicResponse(input,fetcher=fetch){
 const url=new URL(input.url),path=url.pathname;
 if(!['GET','HEAD'].includes(input.method))return Response.json({error:'Bitte auf der Hauptseite anmelden, um Änderungen zu speichern.',accountURL:sourceOrigin+'/account'},{status:405,headers:{...headers,Allow:'GET, HEAD'}});
 if(accountPaths.has(path))return new Response(null,{status:302,headers:{...headers,Location:sourceOrigin+path}});
 if(path==='/api/session')return Response.json({owner:false,canEdit:false,canPublish:false,role:'visitor',signedIn:false},{headers});
 if(path==='/api/apple-status')return appleStatusResponse(fetcher,input.method);
 if(!Object.hasOwn(snapshots,path)&&!publicAPIs.has(path)&&!/^\/functions\/[a-zA-Z0-9_-]+$/.test(path))return new Response('Nicht gefunden',{status:404,headers});
 const upstream=new URL(path,sourceOrigin);
 for(const [key,value]of url.searchParams)if(queryKeys.has(key)&&value.length<=300)upstream.searchParams.set(key,value);
 // Never forward visitor cookies, authorization, identity headers, or arbitrary destinations.
 try{
  const response=await fetcher(upstream,{method:'GET',headers:{Accept:'*/*'},redirect:'error',signal:AbortSignal.timeout(6000)});
  const safe=new Headers(headers);
  for(const key of ['content-type','content-security-policy','x-frame-options','permissions-policy'])if(response.headers.has(key))safe.set(key,response.headers.get(key));
  return new Response(input.method==='HEAD'?null:response.body,{status:response.status,headers:safe});
 }catch{
  const snapshot=snapshots[path];
  // Community records are never archived in this public deployment; avoid resurrecting deleted posts.
  if(!snapshot)return Response.json({error:'Die Community ist vorübergehend nicht erreichbar. Bitte später erneut versuchen.'},{status:503,headers});
  return new Response(input.method==='HEAD'?null:Buffer.from(snapshot.body,'base64'),{headers:{...headers,...snapshot.headers,'X-Snow-Content':'snapshot'}});
 }
}
export default async function handler(req,res){
 try{
  const response=await publicResponse(new Request(new URL(req.url,'https://snowdesktop.invalid'),{method:req.method}));
  res.statusCode=response.status;for(const [key,value]of response.headers)res.setHeader(key,value);
  res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(503,headers);res.end('Vorübergehend nicht erreichbar.');}
}
