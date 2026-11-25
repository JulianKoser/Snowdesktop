import {WORK_ORIGIN, VERCEL_ORIGIN, FORMER_VERCEL_ORIGIN, canonicalOrigin} from './site-origins.js';
import {waitUntil} from '@vercel/functions';
import worker from '../dist/server/index.js';
import {neonDB} from './neon-db.js';
import {shouldScheduleSync} from './replication-duplex.js';
// MARK: No platform identity header supplied by a visitor is trusted on Vercel.
export function externalRequest(url,method,headers,body){
 const clean=new Headers();
 for(const [key,value]of Object.entries(headers)){
  if(value==null||key.toLowerCase().startsWith('oai-')||['cf-access-jwt-assertion','cf-connecting-ip','cf-ipcountry','x-vercel-ip-country','content-length','host','connection'].includes(key.toLowerCase()))continue;
  clean.set(key,Array.isArray(value)?value.join(','):value);
 }
 const country=String(headers['x-vercel-ip-country'] || '').toUpperCase();
 if (/^[A-Z]{2}$/.test(country)) clean.set('cf-ipcountry',country);
 const ip=String(headers['x-vercel-forwarded-for']||'').split(',')[0].trim();
 clean.set('cf-connecting-ip',/^[a-f0-9:.]{3,45}$/i.test(ip)?ip:'unknown');
 return new Request(url,{method,headers:clean,...(['GET','HEAD'].includes(method)?{}:{body})});
}
let database;
export default async function handler(req,res){
 try{
  // Migration must be explicitly completed before this deployment can use live data.
  if(process.env.SNOW_MIGRATION_READY!=='1'||!process.env.DATABASE_URL){res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end('SnowDesktop wird für diesen Standort vorbereitet. Die bisherige Website bleibt erreichbar.');return;}
  const previewHost=process.env.VERCEL_ENV==='preview'?process.env.VERCEL_URL:null;
  const host=String(req.headers.host||'');
  const productionHost=new URL(VERCEL_ORIGIN).host;
  const legacyHost=new URL(FORMER_VERCEL_ORIGIN).host;
  const aliasHosts=[legacyHost,'snowdestop-juliankoser.vercel.app','snowdesktop-juliankoser.vercel.app'];
  const configured=canonicalOrigin(process.env.PUBLIC_ORIGIN)||VERCEL_ORIGIN;
  const origin=host===previewHost?'https://'+previewHost:configured;
  if(new URL(origin).protocol!=='https:')throw Error('Missing production origin');
  const allowed=[new URL(origin).host,productionHost,...aliasHosts,process.env.VERCEL_URL];
  if(!allowed.includes(host)){res.writeHead(400);res.end('Invalid host');return;}
  if(typeof req.url!=='string'||!req.url.startsWith('/')||req.url.startsWith('//')||req.url.includes('\\')){res.writeHead(400);res.end('Invalid request URL');return;}
  const url=new URL(req.url,origin);
  if(url.origin!==origin){res.writeHead(400);res.end('Invalid origin');return;}
  if(host===legacyHost&&url.pathname==='/.well-known/webauthn'&&['GET','HEAD'].includes(req.method)){
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'});
    res.end(req.method==='HEAD'?undefined:JSON.stringify({origins:[WORK_ORIGIN,VERCEL_ORIGIN]}));return;
  }
  if(host!==url.host){res.writeHead(308,{Location:url.href});res.end();return;}
  if(['/signin-with-chatgpt','/signout-with-chatgpt'].includes(url.pathname)){res.writeHead(303,{Location:'/account','Cache-Control':'no-store'});res.end();return;}
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>4000000){res.writeHead(413);res.end('Anfrage zu groß.');return;}chunks.push(chunk);}
  database||=neonDB(process.env.DATABASE_URL);
  const request=externalRequest(url,req.method,req.headers,Buffer.concat(chunks));
  const response=await worker.fetch(request,{DB:database,AUTH_MODE:'passkey-only',PUBLIC_ORIGIN:origin,SNOW_REPLICATION_MODE:'bidirectional',SNOW_LOCAL_PASSKEYS:'1',SNOW_TRUSTED_REPLICA_ORIGIN:origin});
  for(const [key,value]of response.headers)if(key!=='set-cookie')res.setHeader(key,value);
  const cookies=response.headers.getSetCookie();if(cookies.length)res.setHeader('set-cookie',cookies);
  // Work already schedules its database reconciliation on every successful public pulse.
  // No credentials or visitor data travel with this cross-host wake-up.
  if(host===productionHost&&response.ok&&shouldScheduleSync(request)){
    waitUntil(fetch(WORK_ORIGIN+'/api/sync/pulse',{redirect:'error',signal:AbortSignal.timeout(25000)}).then(r=>r.body?.cancel()).catch(()=>{}));
  }
  res.statusCode=response.status;res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end('Vorübergehend nicht verfügbar. Bitte später erneut versuchen.');}
}
