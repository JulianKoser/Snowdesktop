import {transferPending} from './replication-engine.js';
// Work responses never wait for the remote database. Local commits precede this job.
export async function drainOutbound(source,targetFactory,{limit=3}={}){
 const state=await source.prepare('SELECT phase FROM snow_sync_bootstrap WHERE id=1').first();
 if(state?.phase!=='verified')return {status:'not-verified'};
 if(!await source.prepare('SELECT seq FROM snow_sync_outbox LIMIT 1').first())return {status:'caught-up',transferred:0};
 const token=crypto.randomUUID(),now=Date.now();
 const lock=await source.prepare("INSERT INTO site_locks(name,token,expires_at) VALUES ('replication-bootstrap',?,?) ON CONFLICT(name) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at WHERE site_locks.expires_at < ? RETURNING token").bind(token,now+60000,now).first();
 if(lock?.token!==token)return {status:'busy'};
 let retry=false;
 try{return await transferPending(source,await targetFactory(),{limit});}
 catch{retry=true;return {status:'retry-pending'};}
 finally{if(!retry)await source.prepare("DELETE FROM site_locks WHERE name='replication-bootstrap' AND token=?").bind(token).run();}
}
export function scheduleOutbound(context,env,targetFactory){
 if(env.SNOW_REPLICATION_MODE!=='outbound'||env.SNOW_SHARED_DATABASE_READY==='1'||!context?.waitUntil)return;
 // Capture failures inside the background task; they cannot turn local success into an error.
 context.waitUntil(drainOutbound(env.DB,targetFactory,{limit:5}).catch(()=>({status:'retry-pending'})));
}
