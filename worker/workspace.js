import {nextRevision} from '../portable/replica-revision.js';
import {unzipSync, strFromU8, zipSync, strToU8} from 'fflate';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
export async function restoreRoute(req,env,readBody){
 if(env.PRIVATE_SERVICE_ACCESS!=='1'||env.RESTORE_ENABLED!=='1')return json({error:'Import nicht freigegeben'},403);
 if(req.method!=='POST'||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return json({error:'JSON POST erforderlich'},405);
 if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Ursprung verweigert'},403);
 const body=await readBody(req,4000000);
 if(body.row){const row=body.row;if(!Number.isSafeInteger(row.revision)||row.revision<1||!['draft','publish'].includes(row.kind)||!row.config||typeof row.config!=='object')return json({error:'Ungültige Version'},400);
 await env.DB.prepare('INSERT OR IGNORE INTO site_versions (revision,kind,document,created_at,author_id) VALUES (?,?,?,?,?)').bind(row.revision,row.kind,JSON.stringify(row.config),row.createdAt||new Date().toISOString(),'backup-import').run();return json({ok:true,revision:row.revision});}
 if(body.team&&body.operations){for(const m of body.team){if(!['editor','publisher'].includes(m.role)||typeof m.email!=='string')return json({error:'Ungültiges Team'},400);await env.DB.prepare('INSERT OR IGNORE INTO site_team (email,role,active,created_at,updated_at,changed_by) VALUES (?,?,?,?,?,?)').bind(m.email,m.role,m.active?1:0,new Date().toISOString(),new Date().toISOString(),'backup-import').run();}const ops=body.operations;ops.lastRun=null;ops.lastScheduledRun=null;ops.revision=0;await env.DB.prepare('INSERT OR IGNORE INTO site_operations (id,document,revision) VALUES (1,?,0)').bind(JSON.stringify(ops)).run();return json({ok:true});}
 return json({error:'Importdaten fehlen'},400);
}
export async function sourceRoute(req,env,permissions,readBody){
 const path=new URL(req.url).pathname;if(!['/api/editor/source','/api/editor/source.zip'].includes(path))return null;
 if(!permissions.canEdit)return json({error:'Bearbeitungszugriff erforderlich'},403);
 const row=await env.DB.prepare('SELECT * FROM site_source_versions ORDER BY revision DESC LIMIT 1').first();
 const files=row?JSON.parse(row.document):SOURCE_FILES,revision=row?.revision||0;
 if(req.method==='GET'){
  if(path.endsWith('.zip'))return new Response(zipSync(Object.fromEntries(Object.entries(files).map(([p,c])=>[p,strToU8(c)])),{level:6}),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="snowdesktop-quellcode-entwurf.zip"','Cache-Control':'no-store'}});
  return json({revision,files,liveFiles:SOURCE_FILES,savedAt:row?.created_at||null});
 }
 if(req.method!=='POST'||path.endsWith('.zip'))return json({error:'Methode nicht erlaubt'},405);
 if(req.headers.get('origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return json({error:'Ungültiger Ursprung'},403);
 const body=await readBody(req,4000000);if(body.revision!==revision)return json({error:'Neuere Quellcode-Version vorhanden. Lade deine Datei herunter und lade den aktuellen Stand.',conflict:true},409);
 if(!body.files||typeof body.files!=='object'||Array.isArray(body.files)||Object.keys(body.files).length>Math.max(150,Object.keys(SOURCE_FILES).length+20))return json({error:'Ungültiges Dateiprojekt'},400);
 for(const [p,c]of Object.entries(body.files))if(!/^(?:\.?[a-zA-Z0-9_-]+\/)*\.?[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*$/.test(p)||p.includes('..')||/(^|\/)\.env($|\.)/.test(p)&&p!=='.env.example'||typeof c!=='string'||c.length>Math.max(350000,(SOURCE_FILES[p]?.length||0)+16000))return json({error:'Ungültige Datei: '+p},400);
 for(const p of ['worker/index.js','web/index.html','web/editor.js','package.json','.openai/hosting.json'])if(!Object.hasOwn(body.files,p))return json({error:'Erforderliche Datei fehlt: '+p},400);
 try{const manifest=JSON.parse(body.files['.openai/hosting.json']);if(manifest.project_id!==JSON.parse(SOURCE_FILES['.openai/hosting.json']).project_id)throw Error();JSON.parse(body.files['package.json']);}catch{return json({error:'Projektkennung muss erhalten bleiben; JSON-Dateien müssen gültig sein.'},400)}
 const saved=await env.DB.prepare('INSERT INTO site_source_versions (revision,document,created_at,author_id) SELECT ?,?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM site_source_versions) = ?').bind(nextRevision(env,revision),JSON.stringify(body.files),new Date().toISOString(),req.headers.get('oai-authenticated-user-id'),revision).run();
 return saved.meta.changes?json({ok:true,revision:nextRevision(env,revision)}):json({error:'Versionskonflikt',conflict:true},409);
}
