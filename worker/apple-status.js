// Public Apple System Status monitor. Only active incidents from Apple's own feed are exposed.
const FEED='https://www.apple.com/support/systemstatus/data/system_status_en_US.js';
const TTL=60000,STALE=300000;
let cached=null,expires=0,checkedAt=0,inflight=null;
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function activeIncidents(payload){
 const services=Array.isArray(payload?.services)?payload.services:[];
 return services.flatMap(service=>{
  const events=Array.isArray(service?.events)?service.events:[];
  const active=events.filter(event=>!['resolved','completed','closed','complete'].includes(String(event?.eventStatus||'').toLowerCase()));
  return active.length?[{serviceName:String(service.serviceName||service.name||'Apple service').slice(0,100),eventStatus:String(active[0].eventStatus||'ongoing').slice(0,40)}]:[];
 }).slice(0,30);
}
async function load(){
 const response=await fetch(FEED,{headers:{Accept:'application/json, text/javascript;q=0.9'},redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Apple System Status returned '+response.status);
 const raw=await response.text();
 if(raw.length>2000000)throw Error('Apple status feed too large');
 const payload=JSON.parse(raw);
 if(!Array.isArray(payload?.services))throw Error('Unexpected Apple status schema');
 const data={active:activeIncidents(payload),checkedAt:new Date().toISOString(),source:'Apple System Status'};
 cached=data;checkedAt=Date.now();expires=checkedAt+TTL;return data;
}
export async function appleStatusRoute(req){
 const url=new URL(req.url);if(url.pathname!=='/api/apple-status')return null;
 if(req.method!=='GET')return json({error:'GET required'},405);
 if(cached&&Date.now()<expires)return json(cached);
 if(!inflight)inflight=load().finally(()=>{inflight=null});
 try{return json(await inflight)}catch{
  if(cached&&Date.now()-checkedAt<STALE)return json({...cached,stale:true});
  return json({error:'Apple System Status temporarily unavailable',active:[]},503);
 }
}
