const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,'0')).join('');
export async function nativeRequest(req,env,context,handler){
 const url=new URL(req.url);if(url.pathname!=='/api/native')return null;
 if(context.nativeRequest)return json({error:'Ungültige Verschachtelung.'},400);
 if(!['GET','POST'].includes(req.method))return json({error:'Methode nicht erlaubt.'},405);
 const authorization=req.headers.get('authorization')||'';
 if(!/^Bearer sdapp_[a-f0-9]{64}$/.test(authorization))return json({error:'Bitte einen gültigen App-Zugangscode eingeben.'},401);
 const row=await env.DB.prepare('SELECT user_id,email,id FROM native_app_tokens WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?').bind(await hash(authorization.slice(7)),new Date().toISOString()).first();
 if(!row)return json({error:'App-Zugang abgelaufen oder widerrufen. Bitte einen neuen Code anfordern.'},401);
 const path=url.searchParams.get('path')||'/api/session';
 let target;try{target=new URL(path,url.origin)}catch{return json({error:'Ungültiger API-Pfad.'},400)}
 const allowed=['/api/session','/api/content','/api/news','/api/health','/api/editor'].includes(target.pathname)||target.pathname.startsWith('/api/forum/')||target.pathname.startsWith('/api/editor/');
 if(target.origin!==url.origin||!allowed||target.username||target.password)return json({error:'API-Pfad nicht freigegeben.'},403);
 const forward=new Headers(req.headers);for(const name of [...forward.keys()])if(name.toLowerCase().startsWith('oai-authenticated-'))forward.delete(name);
 forward.delete('authorization');forward.delete('cookie');forward.set('oai-authenticated-user-id',row.user_id);forward.set('oai-authenticated-user-email',row.email);forward.set('origin',url.origin);
 return handler.fetch(new Request(target,{method:req.method,headers:forward,...(req.method==='POST'?{body:req.body,duplex:'half'}: {})}),env,{...context,nativeRequest:true});
}
export async function nativeAccessRoute(req,env,permissions,readBody){
 const url=new URL(req.url);if(url.pathname!=='/api/editor/app-access')return null;
 if(!permissions.owner)return json({error:'Nur der Eigentümer verwaltet App-Zugänge.'},403);
 if(req.method==='GET'){
  const {results}=await env.DB.prepare('SELECT id,label,kind,created_at,expires_at,revoked_at FROM native_app_tokens ORDER BY created_at DESC LIMIT 100').all();return json({tokens:results});
 }
 if(req.method!=='POST')return json({error:'Methode nicht erlaubt.'},405);
 if(req.headers.get('origin')!==url.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return json({error:'Ungültige Anfrage.'},403);
 const body=await readBody(req);
 if(body.action==='revoke'&&typeof body.id==='string'){await env.DB.prepare('UPDATE native_app_tokens SET revoked_at=? WHERE id=?').bind(new Date().toISOString(),body.id).run();return json({ok:true})}
 if(body.action!=='create'||!['self','beta'].includes(body.kind)||typeof body.label!=='string'||!body.label.trim()||body.label.length>100||![7,30,90].includes(body.days))return json({error:'Bezeichnung, Zugriffsart und Laufzeit (7/30/90 Tage) angeben.'},400);
 const count=await env.DB.prepare('SELECT COUNT(*) n FROM native_app_tokens WHERE revoked_at IS NULL AND expires_at>?').bind(new Date().toISOString()).first();if(count.n>=50)return json({error:'Maximal 50 aktive Zugänge. Alte Zugänge zuerst widerrufen.'},400);
 const bytes=crypto.getRandomValues(new Uint8Array(32)),token='sdapp_'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),id=crypto.randomUUID(),now=new Date().toISOString(),expires=new Date(Date.now()+body.days*86400000).toISOString();
 const uid=body.kind==='self'?req.headers.get('oai-authenticated-user-id'):'native-beta:'+id,email=body.kind==='self'?(req.headers.get('oai-authenticated-user-email')||''):'';
 await env.DB.prepare('INSERT INTO native_app_tokens (id,token_hash,label,user_id,email,kind,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?)').bind(id,await hash(token),body.label.trim(),uid,email,body.kind,now,expires).run();
 return json({token,id,expiresAt:expires,note:'Der Zugangscode wird nur jetzt angezeigt. Eigenen Zugang nicht an Tester weitergeben.'});
}
