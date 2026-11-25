// MARK: Private collection records use the same account identity on both hosts.
const families=new Set(['iPhone','iPad','Mac','iPod','Apple Watch','AirPods','Sonstiges']);
export async function collectionRoute(req,env,readBody){
 const uid=req.headers.get('oai-authenticated-user-id');
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'private, no-store','vary':'Cookie','x-content-type-options':'nosniff'}});
 if(!uid?.startsWith('pk:'))return reply({error:'Bitte anmelden.'},401);
 const db=env.DB;
 if(req.method==='GET'){
  const rows=await db.prepare('SELECT id,device_family,model,nickname,purchase_year,notes,image_url,visibility,created_at,updated_at FROM apple_collection_items WHERE user_id=? ORDER BY created_at DESC,id').bind(uid).all();
  return reply({items:rows.results});
 }
 if(!['POST','PUT','DELETE'].includes(req.method))return reply({error:'Methode nicht erlaubt.'},405);
 if(req.headers.get('origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Ungültige Anfrage.'},403);
 const b=await readBody(req,12000);
 if(req.method!=='POST'&&!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(b.id||''))return reply({error:'Ungültiges Gerät.'},400);
 if(req.method==='DELETE'){
  const result=await db.prepare('DELETE FROM apple_collection_items WHERE id=? AND user_id=?').bind(b.id,uid).run();
  return result.meta.changes?reply({ok:true}):reply({error:'Gerät nicht gefunden.'},404);
 }
 if(!families.has(b.device_family)||typeof b.model!=='string'||!b.model.trim()||b.model.length>140||typeof b.nickname!=='string'||b.nickname.length>120||typeof b.notes!=='string'||b.notes.length>4000||!['private','public'].includes(b.visibility))return reply({error:'Bitte die Geräteangaben prüfen.'},400);
 if(b.purchase_year!=null&&(!Number.isInteger(b.purchase_year)||b.purchase_year<1970||b.purchase_year>new Date().getUTCFullYear()+1))return reply({error:'Ungültiges Kaufjahr.'},400);
 if(b.image_url!=null&&(typeof b.image_url!=='string'||b.image_url.length>2000||!URL.canParse(b.image_url)||new URL(b.image_url).protocol!=='https:'))return reply({error:'Ungültige Bildadresse.'},400);
 const stamp=new Date().toISOString(),id=req.method==='POST'?crypto.randomUUID():b.id;
 const fields=[b.device_family,b.model.trim(),b.nickname.trim(),b.purchase_year??null,b.notes,b.image_url||null,b.visibility,stamp];
 const write=req.method==='POST'?db.prepare('INSERT INTO apple_collection_items (device_family,model,nickname,purchase_year,notes,image_url,visibility,updated_at,id,user_id,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM apple_collection_items WHERE user_id=?)<1000').bind(...fields,id,uid,stamp,uid):db.prepare('UPDATE apple_collection_items SET device_family=?,model=?,nickname=?,purchase_year=?,notes=?,image_url=?,visibility=?,updated_at=? WHERE id=? AND user_id=?').bind(...fields,id,uid);
 const result=await write.run();
 return result.meta.changes?reply({ok:true,id},req.method==='POST'?201:200):reply({error:'Gerät nicht gefunden oder Sammlung voll.'},409);
}
