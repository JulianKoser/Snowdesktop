import {selectedLanguage} from './localization.js';
import {notice,socialRoute} from './community-social.js';
import {moderationAccess,moderationLog,ensureAccountProfile} from './moderation.js';
const categoryName=value=>value==='SnowDestop'?'SnowDesktop':value;
export const FORUM_CATEGORIES=['Apple','Gaming','Anime','Community','iPhone & iOS','Mac & macOS','iPad & iPadOS','Watch & Zubehör','Apps & Entwicklung','SnowDesktop','Allgemeine Hilfe'];
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers});
const fail=(m,s=400)=>{throw Object.assign(Error(m),{status:s})};
const text=(v,min,max,label)=>{if(typeof v!=='string'||v.trim().length<min||v.length>max)fail(label+': '+min+' bis '+max+' Zeichen erforderlich.');return v.trim()};
export async function forumRoute(req,env,permissions,readBody){
 const url=new URL(req.url);if(!url.pathname.startsWith('/api/forum'))return null;
 const route=url.pathname.slice(10),uid=req.headers.get('oai-authenticated-user-id'),db=env.DB;
 const one=(s,...v)=>db.prepare(s).bind(...v).first(),all=async(s,...v)=>(await db.prepare(s).bind(...v).all()).results;
 await ensureAccountProfile(env,uid);
 const moderation=await moderationAccess(env,uid,permissions.owner,permissions.canEdit),can=right=>moderation.rights.includes(right);
 const social=await socialRoute(route,req,db,uid,moderation,readBody);if(social)return social;
 const profile=uid?await one('SELECT handle,created_at FROM forum_profiles WHERE user_id=?',uid):null;
 const decorate=async posts=>{if(!posts.length)return [];const ids=posts.map(p=>p.id),marks=ids.map(()=>'?').join(',');const counts=await all('SELECT post_id,COUNT(*) n FROM forum_votes WHERE post_id IN ('+marks+') GROUP BY post_id',...ids);const voted=uid?await all('SELECT post_id FROM forum_votes WHERE user_id=? AND post_id IN ('+marks+')',uid,...ids):[];const following=uid?await all('SELECT post_id FROM forum_follows WHERE user_id=? AND post_id IN ('+marks+')',uid,...ids):[];return posts.map(({user_id,...p})=>({...p,category:categoryName(p.category),mine:uid===user_id,votes:counts.find(v=>v.post_id===p.id)?.n||0,voted:voted.some(v=>v.post_id===p.id),following:following.some(v=>v.post_id===p.id)}))};
 const select='SELECT p.*,f.handle,(SELECT COUNT(*) FROM forum_posts a WHERE a.parent_id=p.id AND a.hidden=0) replies FROM forum_posts p JOIN forum_profiles f ON f.user_id=p.user_id ';
 if(req.method==='GET'){
  if(route==='/moderation'){
   if(!moderation.rights.length)fail('Nur Moderation.',403);
   const actions=permissions.owner?['rights','hide','restore','edit','lock','pin','dismiss','ban','permanent-ban','unban','warn']:Object.entries({reports:['dismiss'],posts:['hide','restore'],edit:['edit'],threads:['lock','pin'],members:['ban','permanent-ban','unban','warn']}).filter(([right])=>can(right)).flatMap(([,a])=>a);
   return json({hidden:can('posts')?await all(select+"WHERE p.hidden=1 AND p.user_id NOT LIKE 'deleted:%' ORDER BY p.updated_at DESC LIMIT 100"):[],events:await all('SELECT action,target,reason,created_at FROM forum_moderation_log WHERE action IN ('+actions.map(()=>'?').join(',')+') ORDER BY id DESC LIMIT 100',...actions)});
  }
  if(route==='/members'){
   if(!can('members'))fail('Keine Mitgliederrechte.',403);
   const q='%'+(url.searchParams.get('q')||'').slice(0,80).replace(/[!%_]/g,'!$&')+'%',page=Math.max(0,Math.min(500,Number(url.searchParams.get('page'))||0));
   const rows=await all("SELECT f.user_id,f.handle,s.until_ms,s.reason FROM forum_profiles f LEFT JOIN forum_sanctions s ON s.user_id=f.user_id WHERE f.user_id NOT LIKE 'deleted:%' AND f.handle LIKE ? ESCAPE '!' ORDER BY f.handle LIMIT 51 OFFSET ?",q,page*50);
   return json({members:rows.slice(0,50),more:rows.length>50});
  }

  if(route==='/session')return json({signedIn:!!uid,profile,moderator:moderation.rights.length>0,rights:moderation.rights,ban:moderation.ban,linkedAccount:!!uid?.startsWith('pk:'),warnings:uid?await all("SELECT reason,created_at FROM forum_moderation_log WHERE target=? AND action='warn' ORDER BY id DESC LIMIT 5",uid):[],categories:FORUM_CATEGORIES});
  if(route==='/profile'){const handle=url.searchParams.get('handle')||profile?.handle;if(!handle)return json({error:'Profil nicht gefunden'},404);const p=await one('SELECT handle,created_at FROM forum_profiles WHERE handle=?',handle);if(!p)return json({error:'Profil nicht gefunden'},404);const stats=await one('SELECT COUNT(*) posts,COUNT(CASE WHEN parent_id IS NULL THEN 1 END) questions,COUNT(CASE WHEN parent_id IS NOT NULL THEN 1 END) answers FROM forum_posts WHERE user_id=(SELECT user_id FROM forum_profiles WHERE handle=?) AND hidden=0',handle);const solved=await one('SELECT COUNT(*) n FROM forum_posts q JOIN forum_posts a ON a.id=q.accepted_id WHERE a.user_id=(SELECT user_id FROM forum_profiles WHERE handle=?) AND q.hidden=0 AND a.hidden=0',handle);return json({profile:p,stats:{...stats,solutions:solved.n},posts:await decorate(await all(select+'WHERE p.hidden=0 AND (p.parent_id IS NULL OR EXISTS(SELECT 1 FROM forum_posts parent WHERE parent.id=p.parent_id AND parent.hidden=0)) AND f.handle=? ORDER BY p.created_at DESC LIMIT 40',handle))})}
  if(route==='/reports'){if(!can('reports'))fail('Keine Berechtigung für Meldungen.',403);return json({reports:await all('SELECT r.post_id,r.reason,r.created_at,p.title,p.body,p.parent_id,p.user_id,f.handle FROM forum_reports r JOIN forum_posts p ON p.id=r.post_id JOIN forum_profiles f ON f.user_id=p.user_id WHERE p.hidden=0 ORDER BY r.created_at DESC LIMIT 100')})}
  if(route==='/threads'){
   const q=(url.searchParams.get('q')||'').slice(0,100),category=url.searchParams.get('category')||'',filter=url.searchParams.get('filter')||'latest',page=Math.floor(Math.min(500,Math.max(0,Number(url.searchParams.get('page'))||0)));
   let where='p.parent_id IS NULL AND p.hidden=0',args=[];
   if(q){where+=' AND (p.title LIKE ? ESCAPE \'!\' OR p.body LIKE ? ESCAPE \'!\' OR p.tags LIKE ? ESCAPE \'!\')';const like='%'+q.replace(/[!%_]/g,'!$&')+'%';args.push(like,like,like)}
   if(categoryName(category)==='SnowDesktop'){where+=' AND p.category IN (?,?)';args.push('SnowDesktop','SnowDestop')}
   else if(category){where+=' AND p.category=?';args.push(category)}
   if(filter==='unanswered')where+=' AND NOT EXISTS (SELECT 1 FROM forum_posts a WHERE a.parent_id=p.id AND a.hidden=0)';
   if(filter==='solved')where+=' AND p.accepted_id IS NOT NULL';
   if(['mine','following'].includes(filter)){if(!uid)fail('Bitte anmelden.',401);where+=filter==='mine'?' AND p.user_id=?':' AND EXISTS(SELECT 1 FROM forum_follows w WHERE w.post_id=p.id AND w.user_id=?)';args.push(uid)}
   const order=filter==='top'?'(SELECT COUNT(*) FROM forum_votes v WHERE v.post_id=p.id) DESC,':filter==='popular'?'((SELECT COUNT(*) FROM forum_votes v WHERE v.post_id=p.id)+(SELECT COUNT(*) FROM forum_posts a WHERE a.parent_id=p.id AND a.hidden=0)*2) DESC,':'';
   const rows=await all(select+'WHERE '+where+' ORDER BY p.pinned DESC,'+order+'p.created_at DESC,p.id DESC LIMIT 21 OFFSET ?',...args,page*20);
   const shown=rows.slice(0,20),ids=shown.map(p=>p.id);
   const comments=ids.length?await all('SELECT id,parent_id,handle,body,created_at FROM (SELECT a.id,a.parent_id,f.handle,a.body,a.created_at,ROW_NUMBER() OVER(PARTITION BY a.parent_id ORDER BY a.created_at DESC,a.id DESC) AS rn FROM forum_posts a JOIN forum_profiles f ON f.user_id=a.user_id WHERE a.hidden=0 AND a.parent_id IN ('+ids.map(()=>'?').join(',')+')) ranked WHERE rn<=2 ORDER BY created_at,id',...ids):[];
   const threads=(await decorate(shown)).map(row=>({...row,comments:comments.filter(c=>c.parent_id===row.id)}));
   const stats=await one('SELECT COUNT(*) questions,COUNT(CASE WHEN accepted_id IS NOT NULL THEN 1 END) solved FROM forum_posts WHERE parent_id IS NULL AND hidden=0');return json({threads,more:rows.length>20,stats});
  }
  if(route==='/thread'){const id=url.searchParams.get('id');const thread=await one(select+'WHERE p.id=? AND p.parent_id IS NULL AND p.hidden=0',id);if(!thread)fail('Beitrag nicht gefunden.',404);const page=Math.floor(Math.max(0,Math.min(500,Number(url.searchParams.get('page'))||0)));const answers=await all(select+'WHERE p.parent_id=? AND p.hidden=0 ORDER BY (p.id=?) DESC,p.created_at ASC LIMIT 51 OFFSET ?',id,thread.accepted_id||'',page*50);return json({thread:(await decorate([thread]))[0],answers:await decorate(answers.slice(0,50)),more:answers.length>50})}
  return json({error:'Nicht gefunden'},404);
 }
 if(req.method!=='POST')fail('Methode nicht erlaubt.',405);
 if(!uid)fail('Zum Schreiben bitte anmelden.',401);
 if(req.headers.get('origin')!==url.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))fail('Ungültige Anfrage.',403);
 const b=await readBody(req),now=new Date().toISOString();
 if(moderation.banned){
  const {until_ms:until,reason}=moderation.ban;
  if(Number(until)>=253402300799000)fail('Dein Community-Schreibzugang ist dauerhaft gesperrt: '+reason,403);
  const end=new Intl.DateTimeFormat(selectedLanguage(req),{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(new Date(until));
  fail('Dein Community-Schreibzugang ist bis '+end+' UTC gesperrt: '+reason,403);
 }
 if(['/ban','/unban','/warn'].includes(route)){
  if(!can('members'))fail('Keine Mitgliederrechte.',403);
  if(typeof b.userId!=='string'||!await one('SELECT 1 ok FROM forum_profiles WHERE user_id=?',b.userId))fail('Konto nicht gefunden.',404);
  const role=(await one('SELECT role FROM auth_users WHERE id=?',b.userId))?.role;
  const owner=(await one('SELECT user_id FROM site_owner_identity WHERE id=1'))?.user_id;
  if(role==='owner'||(!permissions.owner&&['editor','publisher'].includes(role))||b.userId===owner||b.userId===uid||(!permissions.owner&&await one('SELECT 1 ok FROM forum_moderators WHERE user_id=?',b.userId)))fail('Dieses Konto ist vor dieser Moderationsaktion geschützt.',403);
  const reason=route==='/unban'?'Sperre aufgehoben':text(b.reason,5,1000,'Begründung');
  if(route==='/ban'){
   if(b.permanent!==true&&(!Number.isInteger(b.hours)||b.hours<1||b.hours>8760))fail('Sperrdauer: 1 bis 8760 Stunden.');
   await db.prepare('INSERT INTO forum_sanctions VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET until_ms=excluded.until_ms,reason=excluded.reason,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(b.userId,b.permanent===true?253402300799000:Date.now()+b.hours*3600000,reason,now,uid).run();
  }
  if(route==='/unban')await db.prepare('DELETE FROM forum_sanctions WHERE user_id=?').bind(b.userId).run();
  await moderationLog(env,uid,route==='/ban'&&b.permanent===true?'permanent-ban':route.slice(1),b.userId,reason);return json({ok:true});
 }
 if(route==='/restore'){
  if(!can('posts'))fail('Keine Beitragsrechte.',403);const post=await one('SELECT * FROM forum_posts WHERE id=?',String(b.id));
  if(!post||post.user_id.startsWith('deleted:'))fail('Beitrag nicht wiederherstellbar.',404);
  if(post.parent_id&&!await one('SELECT 1 ok FROM forum_posts WHERE id=? AND hidden=0',post.parent_id))fail('Zuerst das übergeordnete Thema wiederherstellen.',409);
  await db.prepare('UPDATE forum_posts SET hidden=0,updated_at=? WHERE id=?').bind(now,post.id).run();await moderationLog(env,uid,'restore',post.id);return json({ok:true});
 }

 if(route==='/profile'){if(uid.startsWith('pk:'))fail('Der Community-Name wird in den Kontoeinstellungen verwaltet.',409);if(profile)fail('Dein Community-Name ist bereits festgelegt.',409);const handle=text(b.handle,3,24,'Community-Name');if(!/^[a-zA-Z0-9_-]+$/.test(handle))fail('Bitte nur Buchstaben, Zahlen, Bindestrich oder Unterstrich verwenden.');const saved=await db.prepare('INSERT OR IGNORE INTO forum_profiles (user_id,handle,created_at) VALUES (?,?,?)').bind(uid,handle,now).run();if(!saved.meta.changes)fail('Dieser Community-Name ist bereits vergeben.',409);return json({ok:true})}
 if(!profile&&(!moderation.rights.length||route==='/post'))fail('Bitte zuerst einen Community-Namen wählen.',403);
 if(route==='/post'){
  const parent=b.parent||null;if(parent&&(typeof parent!=='string'||parent.length>100))fail('Ungültige Fragenkennung.');if(parent&&!await one('SELECT id FROM forum_posts WHERE id=? AND parent_id IS NULL AND hidden=0',parent))fail('Frage nicht gefunden.',404);
  if(parent&&(await one('SELECT locked FROM forum_posts WHERE id=?',parent))?.locked&&!can('threads'))fail('Dieses Thema ist geschlossen.',403);
  const title=parent?'':text(b.title,1,160,'Titel'),body=text(b.body,1,20000,'Beitrag');const category=parent?'':categoryName(b.category);if(!parent&&!FORUM_CATEGORIES.includes(category))fail('Bitte ein Thema auswählen.');
  const tags=parent?'':text(b.tags||'',0,100,'Tags').split(',').map(t=>t.trim().replace(/[^\p{L}\p{N} _.-]/gu,'')).filter(Boolean).slice(0,4).join(',');
  const image=b.image||'';if(typeof image!=='string'||image.length>260000||(image&&!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(image)))fail('Bild zu groß oder ungültig.');
  const id=crypto.randomUUID(), write=db.prepare('INSERT INTO forum_posts (id,parent_id,user_id,title,body,category,tags,image,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM forum_posts WHERE user_id=? AND created_at>? AND '+(parent?'parent_id IS NOT NULL':'parent_id IS NULL')+')').bind(id,parent,uid,title,body,category,tags,image,now,now,uid,new Date(Date.now()-(parent?2500:15000)).toISOString());
  const notices=[];
  const makeNotice=(recipient,kind)=>notice(db,{id:kind+':'+id+':'+recipient,recipient,actor:uid,kind,postId:parent||id,time:now},'EXISTS(SELECT 1 FROM forum_posts WHERE id=?)',[id]);
  if(parent){const author=await one('SELECT user_id FROM forum_posts WHERE id=?',parent);if(author)notices.push(makeNotice(author.user_id,'comment'));}
  const mentions=[...new Set(Array.from(body.matchAll(/(?:^|\s)@([\p{L}\p{N}_-]{2,60})/gu),m=>m[1]))].slice(0,8);
  if(mentions.length){const people=await all('SELECT user_id FROM forum_profiles WHERE handle IN ('+mentions.map(()=>'?').join(',')+')',...mentions);for(const person of people)notices.push(makeNotice(person.user_id,'mention'));}
  const [saved]=await db.batch([write,...notices]);
  if(!saved.meta.changes)fail('Bitte einen Moment zwischen Beiträgen warten.',429);
  return json({id,parent});
 }
 if(typeof b.id!=='string'||!b.id||b.id.length>100)fail('Ungültige Beitragskennung.');
 const post=await one('SELECT * FROM forum_posts WHERE id=? AND hidden=0',b.id);if(!post)fail('Beitrag nicht gefunden.',404);
 if(['/lock','/pin'].includes(route)){
  if(!can('threads')||post.parent_id)fail('Keine Themenrechte oder kein Hauptthema.',403);
  if(typeof b.enabled!=='boolean')fail('Ungültiger Status.');
  await db.prepare('UPDATE forum_posts SET '+(route==='/lock'?'locked':'pinned')+'=? WHERE id=?').bind(b.enabled?1:0,post.id).run();await moderationLog(env,uid,route.slice(1),post.id,b.enabled?'aktiv':'aufgehoben');return json({ok:true});
 }
 if(['/post','/edit','/vote','/accept','/report'].includes(route)&&!can('threads')){const parent=post.parent_id?await one('SELECT locked,hidden FROM forum_posts WHERE id=?',post.parent_id):post;if(parent?.hidden)fail('Thema nicht verfügbar.',404);if(parent?.locked&&route!=='/report')fail('Dieses Thema ist geschlossen.',403);}
 if(route==='/dismiss'){if(!can('reports'))fail('Keine Berechtigung für Meldungen.',403);await db.prepare('DELETE FROM forum_reports WHERE post_id=?').bind(post.id).run();await moderationLog(env,uid,'dismiss',post.id);return json({ok:true})}
 if(route==='/edit'){if(post.user_id!==uid&&!can('edit'))fail('Kein Zugriff.',403);await db.prepare('UPDATE forum_posts SET body=?,title=?,updated_at=? WHERE id=?').bind(text(b.body,1,20000,'Beitrag'),post.parent_id?'':text(b.title,1,160,'Titel'),now,post.id).run();if(post.user_id!==uid)await moderationLog(env,uid,'edit',post.id);return json({ok:true})}
 if(route==='/delete'){if(post.user_id!==uid&&!can('posts'))fail('Kein Zugriff.',403);await db.prepare('UPDATE forum_posts SET hidden=1 WHERE id=?').bind(post.id).run();await db.prepare('UPDATE forum_posts SET accepted_id=NULL WHERE accepted_id=?').bind(post.id).run();await moderationLog(env,uid,'hide',post.id,typeof b.reason==='string'?b.reason:'');return json({ok:true})}
 if(route==='/accept'){if(!post.parent_id)fail('Bitte eine Antwort auswählen.');const question=await one('SELECT user_id FROM forum_posts WHERE id=? AND hidden=0',post.parent_id);if(!question)fail('Frage nicht gefunden.',404);if(question.user_id!==uid&&!can('threads'))fail('Nur die fragende Person oder Moderation kann die Lösung markieren.',403);await db.prepare('UPDATE forum_posts SET accepted_id=CASE WHEN accepted_id=? THEN NULL ELSE ? END WHERE id=?').bind(post.id,post.id,post.parent_id).run();return json({ok:true})}
 if(route==='/vote'||route==='/follow'){
  if(route==='/follow'&&post.parent_id)fail('Nur Fragen können gemerkt werden.');
  if(b.enabled!==undefined&&typeof b.enabled!=='boolean')fail('Ungültiger Status.');
  const table=route==='/vote'?'forum_votes':'forum_follows';
  const enabled=b.enabled??!await one('SELECT 1 n FROM '+table+' WHERE post_id=? AND user_id=?',post.id,uid);
  const writes=[db.prepare(enabled?'INSERT OR IGNORE INTO '+table+' (post_id,user_id) VALUES (?,?)':'DELETE FROM '+table+' WHERE post_id=? AND user_id=?').bind(post.id,uid)];
  if(route==='/vote'&&post.user_id!==uid){
   const id='like:'+post.id+':'+uid;
   writes.push(enabled?notice(db,{id,recipient:post.user_id,actor:uid,kind:'like',postId:post.parent_id||post.id,time:now}):db.prepare('DELETE FROM community_notifications WHERE id=?').bind(id));
  }
  await db.batch(writes);return json({ok:true,enabled});
 }
 if(route==='/report'){await db.prepare('INSERT OR REPLACE INTO forum_reports (post_id,user_id,reason,created_at) VALUES (?,?,?,?)').bind(post.id,uid,text(b.reason,5,1000,'Meldegrund'),now).run();return json({ok:true})}
 fail('Nicht gefunden.',404);
}
