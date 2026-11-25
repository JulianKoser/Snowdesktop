export const MOD_RIGHTS=['reports','posts','edit','threads','members'];
const reply=(v,s=200)=>Response.json(v,{status:s,headers:{'cache-control':'no-store'}});
export async function moderationAccess(env,uid,owner,developer=false){
 const ban=uid?await env.DB.prepare('SELECT until_ms,reason FROM forum_sanctions WHERE user_id=? AND until_ms>?').bind(uid,Date.now()).first():null;
 const row=uid?await env.DB.prepare('SELECT permissions FROM forum_moderators WHERE user_id=?').bind(uid).first():null;
 const rights=owner||developer?MOD_RIGHTS:row?JSON.parse(row.permissions).filter(x=>MOD_RIGHTS.includes(x)):[];
 return {rights:ban&&!owner?[]:rights,banned:!!ban&&!owner,ban:ban&&!owner?ban:null};
}
export async function moderationLog(env,actor,action,target,reason=''){
 await env.DB.prepare('INSERT INTO forum_moderation_log (actor,action,target,reason,created_at) VALUES (?,?,?,?,?)').bind(actor,action,target,reason.slice(0,1000),new Date().toISOString()).run();
 await env.DB.prepare('DELETE FROM forum_moderation_log WHERE id NOT IN (SELECT id FROM forum_moderation_log ORDER BY id DESC LIMIT 1000)').run();
}
export async function moderationAdminRoute(req,env,p,readBody,requireFresh){
 const u=new URL(req.url);if(u.pathname!=='/api/editor/moderators')return null;
 if(!p.owner)return reply({error:'Nur der Eigentümer vergibt Moderationsrechte.'},403);
 if(req.method==='GET'){
  const q='%'+(u.searchParams.get('q')||'').slice(0,80).replace(/[!%_]/g,'!$&')+'%';const page=Math.max(0,Math.min(500,Number(u.searchParams.get('page'))||0));
  const users=(await env.DB.prepare("SELECT f.user_id,f.handle,u.role,u.active,m.permissions,s.until_ms,s.reason FROM forum_profiles f LEFT JOIN auth_users u ON u.id=f.user_id LEFT JOIN forum_moderators m ON m.user_id=f.user_id LEFT JOIN forum_sanctions s ON s.user_id=f.user_id WHERE f.user_id NOT LIKE 'deleted:%' AND (f.handle LIKE ? ESCAPE '!' OR f.user_id LIKE ? ESCAPE '!') ORDER BY f.handle LIMIT 51 OFFSET ?").bind(q,q,page*50).all()).results;
  return reply({users:users.slice(0,50).map(x=>({...x,permissions:x.permissions?JSON.parse(x.permissions):[]})),more:users.length>50,rights:MOD_RIGHTS});
 }
 if(req.method!=='POST')return reply({error:'Methode nicht erlaubt.'},405);
 if(req.headers.get('origin')!==u.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Ungültige Anfrage.'},403);
 await requireFresh(req,env);const b=await readBody(req,8000);
 if(typeof b.userId!=='string'||!Array.isArray(b.permissions)||b.permissions.some(x=>!MOD_RIGHTS.includes(x)))return reply({error:'Ungültige Rechte.'},400);
 if(!await env.DB.prepare('SELECT 1 ok FROM forum_profiles WHERE user_id=?').bind(b.userId).first())return reply({error:'Community-Konto nicht gefunden.'},404);
 if((await env.DB.prepare('SELECT role FROM auth_users WHERE id=?').bind(b.userId).first())?.role==='owner'||(await env.DB.prepare('SELECT user_id FROM site_owner_identity WHERE id=1').first())?.user_id===b.userId)return reply({error:'Eigentümerrechte bleiben geschützt.'},403);
 const actor=req.headers.get('oai-authenticated-user-id'),rights=[...new Set(b.permissions)];
 if(rights.length)await env.DB.prepare('INSERT INTO forum_moderators VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET permissions=excluded.permissions,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(b.userId,JSON.stringify(rights),new Date().toISOString(),actor).run();else await env.DB.prepare('DELETE FROM forum_moderators WHERE user_id=?').bind(b.userId).run();
 await moderationLog(env,actor,'rights',b.userId,rights.join(',')||'Alle Rechte entzogen');return reply({ok:true});
}
export async function ensureAccountProfile(env,uid){
 if(!uid?.startsWith('pk:'))return;
 const user=await env.DB.prepare('SELECT name,name_changed_at FROM auth_users WHERE id=? AND active=1').bind(uid).first();if(!user)return;
 const profile=await env.DB.prepare('SELECT handle FROM forum_profiles WHERE user_id=?').bind(uid).first();
 if(profile){if(profile.handle!==user.name&&!user.name_changed_at)await env.DB.prepare('UPDATE auth_users SET name=? WHERE id=? AND name_changed_at=0').bind(profile.handle,uid).run();return;}
 let handle=user.name;const conflict=await env.DB.prepare('SELECT 1 ok FROM forum_profiles WHERE handle=? COLLATE NOCASE').bind(handle).first();if(conflict)handle='Gast-'+crypto.randomUUID().slice(0,12);
 await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO forum_profiles VALUES (?,?,?)').bind(uid,handle,new Date().toISOString()),env.DB.prepare('UPDATE auth_users SET name=(SELECT handle FROM forum_profiles WHERE user_id=?) WHERE id=? AND name_changed_at=0').bind(uid,uid)]);
}
