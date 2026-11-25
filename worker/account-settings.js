export const ACCOUNT_DEFAULTS={registrationEnabled:true,title:'Dein SnowDesktop.',intro:'Ein Passkey. Kein Passwort. Keine E-Mail nötig.',loginLabel:'Mit Passkey anmelden',registerLabel:'Passkey erstellen',accent:'#386aab',background:'#171334',card:'#f7f8fb',radius:14,width:600,sessionHours:8};
const reply=(v,s=200)=>Response.json(v,{status:s,headers:{'cache-control':'no-store'}});
export async function accountSettings(env){const r=await env.DB.prepare('SELECT document,revision FROM account_settings WHERE id=1').first();return {settings:{...ACCOUNT_DEFAULTS,...(r?JSON.parse(r.document.replace(/SnowDestop|Snow Desktop/g,'SnowDesktop')):{})},revision:r?.revision||0};}
export async function accountSettingsRoute(req,env,permissions,readBody,requireFresh,audit){
 if(new URL(req.url).pathname!=='/api/editor/account-settings')return null;
 if(!permissions.owner)return reply({error:'Nur der Eigentümer verwaltet die Anmeldung.'},403);
 if(req.method==='GET')return reply(await accountSettings(env));
 if(req.method!=='POST')return reply({error:'Methode nicht erlaubt.'},405);
 if(req.headers.get('origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Ungültige Anfrage.'},403);
 await requireFresh(req,env);const b=await readBody(req,8000),v=b.settings;
 if(!v||typeof v!=='object'||Array.isArray(v)||!Number.isInteger(b.revision))return reply({error:'Ungültige Einstellungen.'},400);
 const next={};for(const k of ['title','intro','loginLabel','registerLabel']){if(typeof v[k]!=='string'||!v[k].trim()||v[k].length>(k==='intro'?400:80))return reply({error:'Texte fehlen oder sind zu lang.'},400);next[k]=v[k].trim();}
 for(const k of ['accent','background','card']){if(!/^#[a-f0-9]{6}$/i.test(v[k]||''))return reply({error:'Ungültige Farbe.'},400);next[k]=v[k];}
 for(const [k,min,max]of [['radius',0,32],['width',360,900],['sessionHours',1,24]]){if(!Number.isInteger(v[k])||v[k]<min||v[k]>max)return reply({error:'Ungültiger Wert: '+k},400);next[k]=v[k];}
 if(typeof v.registrationEnabled!=='boolean')return reply({error:'Registrierung muss an oder aus sein.'},400);next.registrationEnabled=v.registrationEnabled;
 const r=b.revision===0?await env.DB.prepare('INSERT OR IGNORE INTO account_settings (id,document,revision) VALUES (1,?,1)').bind(JSON.stringify(next)).run():await env.DB.prepare('UPDATE account_settings SET document=?,revision=revision+1 WHERE id=1 AND revision=?').bind(JSON.stringify(next),b.revision).run();
 if(!r.meta.changes)return reply({error:'Einstellungen wurden zwischenzeitlich geändert. Bitte neu laden.'},409);
 await audit(env,req.headers.get('oai-authenticated-user-id'),'account.settings.updated',{});return reply(await accountSettings(env));
}
