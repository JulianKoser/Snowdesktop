import {synchronize} from '../portable/replication-duplex.js';
import {neonDB} from '../portable/neon-db.js';
import {bootstrapStep} from '../portable/replication-bootstrap.js';
import {transferPending} from '../portable/replication-engine.js';
import {replicationCounts,verifyAccountRecords} from '../portable/replication-verification.js';
const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function authorized(req,secret){
 if(typeof secret!=='string'||secret.length<48)return false;
 const actual=req.headers.get('authorization')||'';const expected='Bearer '+secret;if(actual.length!==expected.length)return false;
 const a=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(actual)));
 const b=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(expected)));let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
export async function replicationBootstrapRoute(req,env){
 const path=new URL(req.url).pathname;if(!['/api/internal/replication-bootstrap','/api/internal/replication-sync'].includes(path))return null;
 if(env.SNOW_REPLICATION_BOOTSTRAP!=='1'&&env.SNOW_REPLICATION_MODE!=='bidirectional')return reply({error:'Not enabled'},404);
 if(req.method!=='POST')return reply({error:'POST required'},405);
 if(req.headers.has('origin')||!await authorized(req,env.SNOW_REPLICATION_TOKEN))return reply({error:'Not authorized'},403);
 if(env.SNOW_SHARED_DATABASE_READY==='1'||!env.NEON_DATABASE_URL)return reply({error:'Independent database configuration required'},409);
 if(path==='/api/internal/replication-sync')return reply(await synchronize(env.DB,()=>neonDB(env.NEON_DATABASE_URL)));
 if(env.SNOW_REPLICATION_MODE==='bidirectional')return reply({error:'Use the grouped synchronization endpoint'},409);
 const token=crypto.randomUUID(),stamp=Date.now();
 const lock=await env.DB.prepare("INSERT INTO site_locks(name,token,expires_at) VALUES ('replication-bootstrap',?,?) ON CONFLICT(name) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at WHERE site_locks.expires_at < ? RETURNING token").bind(token,stamp+180000,stamp).first();
 if(lock?.token!==token)return reply({status:'busy'},409);
 let stage='initial-copy';
 try{
  const target=neonDB(env.NEON_DATABASE_URL);
  const state=await bootstrapStep(env.DB,target);
  if(state.phase==='copying')return reply(state);
  stage='catchup';
  const transfer=await transferPending(env.DB,target,{limit:3});
  if(transfer.status!=='caught-up')return reply({...state,phase:'catchup',...transfer});
  stage='counts';
  const counts=await replicationCounts(env.DB,target);
  stage='account-comparison';
  const accounts=await verifyAccountRecords(env.DB,target);
  const pending=await env.DB.prepare('SELECT COUNT(*) AS n FROM snow_sync_outbox').first();
  const verified=counts.every(x=>x.equal)&&accounts.every(x=>x.equal)&&pending.n===0;
  if(verified)await env.DB.prepare("UPDATE snow_sync_bootstrap SET phase='verified' WHERE id=1").run();
  return reply({...state,phase:verified?'verified':'catchup',counts,accounts,pending:pending.n,continuousSync:false});
 }
 catch(error){console.error('Replication stage failed',stage,String(error?.message||'Unknown').replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[redacted]').slice(0,250));return reply({error:'Transfer paused; source data unchanged and checkpoint retained',stage},503);}
 finally{await env.DB.prepare("DELETE FROM site_locks WHERE name='replication-bootstrap' AND token=?").bind(token).run();}
}
