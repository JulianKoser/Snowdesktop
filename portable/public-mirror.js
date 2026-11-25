// MARK: Transitional public Vercel site. Authentication stays on the original RP origin.
import snapshots from './public-mirror-data.json' with {type:'json'};
import {WORK_ORIGIN as sourceOrigin} from './site-origins.js';
export {sourceOrigin};
const publicAPIs=new Set(['/api/content','/api/news','/api/forum/session','/api/forum/threads','/api/forum/thread','/api/forum/profile']);
const queryKeys=new Set(['lang','colorMode','channel','q','category','filter','page','id','handle','source','limit']);
const accountPaths=new Set(['/account','/account/','/editor','/editor/','/signin-with-chatgpt','/signout-with-chatgpt']);
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export async function publicResponse(input,fetcher=fetch){
 const url=new URL(input.url),path=url.pathname;
 if(!['GET','HEAD'].includes(input.method))return Response.json({error:'Bitte auf der Hauptseite anmelden, um Änderungen zu speichern.',accountURL:sourceOrigin+'/account'},{status:405,headers:{...headers,Allow:'GET, HEAD'}});
 if(accountPaths.has(path))return new Response(null,{status:302,headers:{...headers,Location:sourceOrigin+path}});
 if(path==='/api/session')return Response.json({owner:false,canEdit:false,canPublish:false,role:'visitor',signedIn:false},{headers});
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
