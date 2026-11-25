// MARK: Community relationships, private conversations and in-app notifications
const GROUPS = new Map([['Apple', '🍎'], ['Gaming', '🎮'], ['Anime', '🌸']]);
const SOCIAL = new Set(['/friends', '/friend', '/groups', '/group', '/messages', '/message', '/notifications', '/notifications/read', '/history', '/chat-read']);
const json = value => Response.json(value, { headers: { 'cache-control': 'private, no-store' } });
const fail = (message, status) => { throw Object.assign(new Error(message), {status}); };
const list = async (db, sql, ...args) => (await db.prepare(sql).bind(...args).all()).results;
const one = (db, sql, ...args) => db.prepare(sql).bind(...args).first();

function pair(a, b) {
  return a < b ? [a, b] : [b, a];
}

export function notice(db, {id, recipient, actor, kind, postId = null, time}, condition = '1=1', args = []) {
  return db.prepare('INSERT INTO community_notifications (id,user_id,actor,kind,post_id,created_at,seen) SELECT ?,?,?,?,?,?,0 WHERE ?<>? AND ' + condition + ' ON CONFLICT(id) DO NOTHING')
    .bind(id, recipient, actor, kind, postId, time, recipient, actor, ...args);
}

async function memberHistory(db, url, can) {
  if (!can('members')) fail('Keine Mitgliederrechte.', 403);
  const byId = url.searchParams.get('userId');
  const member = await one(db, 'SELECT f.user_id,f.handle,s.until_ms,s.reason FROM forum_profiles f LEFT JOIN forum_sanctions s ON f.user_id=s.user_id WHERE f.' +
    (byId ? 'user_id=?' : 'handle=? COLLATE NOCASE'), byId || url.searchParams.get('handle') || '');
  if (!member || member.user_id.startsWith('deleted:')) fail('Konto nicht gefunden.', 404);
  const args = [member.user_id];
  const [posts, reports, events] = await Promise.all([
    list(db, 'SELECT id,parent_id,title,body,created_at,hidden FROM forum_posts WHERE user_id=?' + (can('posts') ? '' : ' AND hidden=0') + ' ORDER BY created_at DESC LIMIT 50', ...args),
    can('reports') ? list(db, 'SELECT r.post_id,r.reason,r.created_at FROM forum_reports r JOIN forum_posts p ON p.id=r.post_id WHERE p.user_id=? ORDER BY r.created_at DESC LIMIT 50', ...args) : [],
    list(db, "SELECT action,reason,created_at FROM forum_moderation_log WHERE (target=? AND action IN ('ban','permanent-ban','unban','warn')) OR (target IN (SELECT id FROM forum_posts WHERE user_id=?) AND action IN ('hide','restore','edit','lock','pin','dismiss')) ORDER BY id DESC LIMIT 100", member.user_id, member.user_id)
  ]);
  return json({member,posts,reports,events});
}

async function friendList(db, uid, url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0,60);
  const relations = await list(db, 'SELECT f.handle,a.requested_by,a.state FROM community_friends a JOIN forum_profiles f ON f.user_id=CASE WHEN a.user_low=? THEN a.user_high ELSE a.user_low END WHERE a.user_low=? OR a.user_high=? ORDER BY f.handle', uid, uid, uid);
  const people = q ? await list(db, "SELECT handle FROM forum_profiles WHERE user_id<>? AND user_id NOT LIKE 'deleted:%' AND handle LIKE ? ESCAPE '!' ORDER BY handle LIMIT 30", uid, '%' + q.replace(/[!%_]/g,'!$&') + '%') : [];
  const handles = rows => rows.map(({handle}) => ({handle}));
  return json({friends:handles(relations.filter(r=>r.state==='accepted')),incoming:handles(relations.filter(r=>r.state==='pending'&&r.requested_by!==uid)),outgoing:handles(relations.filter(r=>r.state==='pending'&&r.requested_by===uid)),people});
}

async function friendship(db, uid, peer, action, time) {
  const [low, high] = pair(uid,peer);
  const key = [low,high];
  const relation = 'SELECT 1 FROM community_friends WHERE user_low=? AND user_high=?';
  let statement;
  const update = [];
  if (action === 'request') {
    statement = db.prepare("INSERT INTO community_friends(user_low,user_high,requested_by,state,created_at) SELECT ?,?,?,'pending',? WHERE (SELECT COUNT(*) FROM community_friends WHERE requested_by=? AND state='pending')<100 ON CONFLICT(user_low,user_high) DO NOTHING").bind(low, high, uid, time, uid);
    update.push(notice(db,{id:'friend:'+uid+':'+peer,recipient:peer,actor:uid,kind:'friend-request',time},'EXISTS('+relation+" AND requested_by=? AND state='pending')",[...key,uid]));
  } else if (action === 'accept') {
    statement = db.prepare("UPDATE community_friends SET state='accepted' WHERE user_low=? AND user_high=? AND requested_by=? AND state='pending'").bind(...key,peer);
    update.push(db.prepare('DELETE FROM community_notifications WHERE id=? AND user_id=?').bind('friend:'+peer+':'+uid,uid),
      notice(db,{id:'accepted:'+uid+':'+peer,recipient:peer,actor:uid,kind:'friend-accepted',time},'EXISTS('+relation+" AND requested_by=? AND state='accepted')",[...key,peer]));
  } else {
    const condition = {decline:"state='pending' AND requested_by=?",cancel:"state='pending' AND requested_by=?",remove:"state='accepted'"}[action];
    if (!condition) fail('Ungültige Anfrage.',400);
    statement = db.prepare('DELETE FROM community_friends WHERE user_low=? AND user_high=? AND '+condition).bind(...key,...(action==='remove'?[]:[action==='cancel'?uid:peer]));
    update.push(db.prepare('DELETE FROM community_notifications WHERE id IN (?,?,?,?) AND NOT EXISTS('+relation+')').bind('friend:'+uid+':'+peer,'friend:'+peer+':'+uid,'accepted:'+uid+':'+peer,'accepted:'+peer+':'+uid,...key));
  }
  const [result] = await db.batch([statement,...update]);
  if (!result.meta.changes) fail('Die Freundschaftsanfrage ist nicht mehr verfügbar oder das Limit ist erreicht.',409);
  return json({ok:true});
}

export async function socialRoute(route, req, db, uid, rights, readBody) {
  if (!SOCIAL.has(route)) return null;
  const url = new URL(req.url);
  if (req.method==='GET' && route==='/groups') {
    const rows = await list(db,'SELECT group_name,COUNT(*) members,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) joined FROM community_memberships GROUP BY group_name',uid||'');
    return json({groups:Array.from(GROUPS,([name,icon])=>{const row=rows.find(r=>r.group_name===name);return {name,icon,members:Number(row?.members||0),joined:!!row?.joined};})});
  }
  if (!uid) fail('Bitte anmelden.',401);
  if (req.method==='GET') {
    if (route==='/history') return memberHistory(db,url,right=>rights.rights.includes(right));
    if (route==='/friends') return friendList(db,uid,url);
    if (route==='/notifications') {
      const items=await list(db,'SELECT n.id,n.kind,f.handle,n.post_id,n.created_at,n.seen FROM community_notifications n JOIN forum_profiles f ON f.user_id=n.actor WHERE n.user_id=? AND (n.post_id IS NULL OR EXISTS(SELECT 1 FROM forum_posts p WHERE p.id=n.post_id AND p.hidden=0)) ORDER BY n.created_at DESC,n.id DESC LIMIT 100',uid);
      return json({items:items.map(({seen,...n})=>({...n,read:!!seen}))});
    }
    if (route==='/messages') {
      const handle=url.searchParams.get('handle');
      if (handle) {
        const peer=await one(db,"SELECT user_id FROM forum_profiles WHERE handle=? COLLATE NOCASE AND user_id NOT LIKE 'deleted:%'",handle);
        if (!peer) fail('Konto nicht gefunden.',404);
        const before=url.searchParams.get('before')||'9999';
        const messages=await list(db,'SELECT m.id,f.handle,m.body,m.created_at,m.sender FROM community_messages m JOIN forum_profiles f ON f.user_id=m.sender WHERE ((m.sender=? AND m.recipient=?) OR (m.sender=? AND m.recipient=?)) AND m.created_at<? ORDER BY m.created_at DESC,m.id DESC LIMIT 100',uid,peer.user_id,peer.user_id,uid,before);
        const unread=await one(db,"SELECT COUNT(*) count FROM community_notifications WHERE user_id=? AND actor=? AND kind='message' AND seen=0",uid,peer.user_id);
        return json({unread:Number(unread?.count||0),messages:messages.reverse().map(({sender,...m})=>({...m,mine:sender===uid})),more:messages.length===100});
      }
      const conversations=await list(db,'SELECT handle,body,created_at FROM (SELECT f.handle,m.body,m.created_at,ROW_NUMBER() OVER (PARTITION BY f.user_id ORDER BY m.created_at DESC,m.id DESC) AS line FROM community_messages m JOIN forum_profiles f ON f.user_id=CASE WHEN m.sender=? THEN m.recipient ELSE m.sender END WHERE m.sender=? OR m.recipient=?) x WHERE line=1 ORDER BY created_at DESC LIMIT 100',uid,uid,uid);
      return json({conversations});
    }
    fail('Methode nicht erlaubt.',405);
  }
  if (req.method!=='POST') fail('Methode nicht erlaubt.',405);
  if (req.headers.get('origin')!==url.origin || !/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'')) fail('Ungültige Anfrage.',403);
  if (rights.banned && !['/notifications/read','/chat-read'].includes(route)) fail('Dein Community-Schreibzugang ist gesperrt.',403);
  const b=await readBody(req,24000),time=new Date().toISOString();
  if (route==='/chat-read') {
    await db.prepare("UPDATE community_notifications SET seen=1 WHERE user_id=? AND kind='message' AND actor=(SELECT user_id FROM forum_profiles WHERE handle=? COLLATE NOCASE)").bind(uid,String(b.handle||'').slice(0,60)).run();
    return json({ok:true});
  }
  if (route==='/notifications/read') {
    await db.prepare('UPDATE community_notifications SET seen=1 WHERE user_id=? AND seen=0').bind(uid).run();
    return json({ok:true});
  }
  if (route==='/group') {
    if (!GROUPS.has(b.name)||typeof b.joined!=='boolean') fail('Ungültige Gruppe.',400);
    const stmt=b.joined?db.prepare('INSERT OR IGNORE INTO community_memberships(user_id,group_name,created_at) VALUES (?,?,?)').bind(uid,b.name,time):db.prepare('DELETE FROM community_memberships WHERE user_id=? AND group_name=?').bind(uid,b.name);
    await stmt.run();
    return json({ok:true});
  }
  if (route!=='/friend'&&route!=='/message') fail('Methode nicht erlaubt.',405);
  const peer=await one(db,"SELECT user_id FROM forum_profiles WHERE handle=? COLLATE NOCASE AND user_id NOT LIKE 'deleted:%'",String(b.handle||'').slice(0,60));
  if (!peer || peer.user_id===uid) fail('Gültiges Community-Mitglied erforderlich.',400);
  if (!await one(db,'SELECT 1 ok FROM forum_profiles WHERE user_id=?',uid)) fail('Bitte zuerst einen Community-Namen wählen.',403);
  if (route==='/friend') return friendship(db,uid,peer.user_id,b.action,time);
  const body=typeof b.body==='string'?b.body.trim():'';
  if (!body || body.length>4000) fail('Eine Nachricht darf 1 bis 4000 Zeichen enthalten.',400);
  const id=crypto.randomUUID();
  const [saved]=await db.batch([
    db.prepare("INSERT INTO community_messages(id,sender,recipient,body,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM community_friends WHERE user_low=? AND user_high=? AND state='accepted') AND (SELECT COUNT(*) FROM community_messages WHERE sender=? AND created_at>?)<20").bind(id,uid,peer.user_id,body,time,...pair(uid,peer.user_id),uid,new Date(Date.now()-60000).toISOString()),
    notice(db,{id,recipient:peer.user_id,actor:uid,kind:'message',time},'EXISTS(SELECT 1 FROM community_messages WHERE id=?)',[id])
  ]);
  if (!saved.meta.changes) fail('Nachrichten sind zwischen Freunden möglich. Höchstens 20 Nachrichten pro Minute.',403);
  return json({id});
}
