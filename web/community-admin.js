const n=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const labels={reports:'Meldungen ansehen und abschließen',posts:'Beiträge ausblenden und wiederherstellen',edit:'Fremde Beiträge bearbeiten',threads:'Themen schließen, anheften und Lösungen markieren',members:'Mitglieder verwarnen und zeitweise sperren'};
function input(p,label,value,type='text'){const l=n('label',label),e=n('input');e.type=type;e.value=value;l.append(e);p.append(l);return e;}
function button(p,label,fn,ctx){const b=n('button',label);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){ctx.status(e.message,true);}finally{b.disabled=false;}};p.append(b);return b;}
export async function renderAccountAdmin(ctx){
 const p=ctx.panel;p.replaceChildren(n('h2','Anmeldung & Kontodesign'));if(!ctx.permissions.owner){p.append(n('p','Nur der Eigentümer verwaltet Anmeldeeinstellungen.'));return;}
 const {settings,revision}=await ctx.api('/api/editor/account-settings');
 p.append(n('p','Diese Einstellungen werden beim Speichern sofort wirksam, ohne ChatGPT und ohne neuen Build. Bestehende Sitzungen behalten ihre bisherige Laufzeit. Die Anmeldung bleibt erreichbar, auch wenn du neue Registrierungen schließt.'));
 const form=n('div'),fields={};p.append(form);
 for(const [key,label]of [['title','Überschrift'],['intro','Einleitung'],['loginLabel','Text: Anmelden'],['registerLabel','Text: Registrieren'],['accent','Akzentfarbe'],['background','Hintergrund'],['card','Kartenfarbe'],['radius','Eckenradius (0–32 px)'],['width','Kartenbreite (360–900 px)'],['sessionHours','Sitzungsdauer (1–24 Stunden)']])fields[key]=input(form,label,settings[key],['accent','background','card'].includes(key)?'color':['radius','width','sessionHours'].includes(key)?'number':'text');
 const l=n('label','Neue Registrierungen erlauben'),enabled=n('input');enabled.type='checkbox';enabled.checked=settings.registrationEnabled;l.prepend(enabled);form.append(l);
 const preview=n('div');preview.className='section-card';p.append(n('h3','Gestaltungsvorschau'),preview);
 function paint(){preview.replaceChildren(n('h2',fields.title.value),n('p',fields.intro.value));const b=n('button',fields.loginLabel.value);b.disabled=true;b.style.background=fields.accent.value;b.style.color='white';preview.append(b,n('p',fields.registerLabel.value));preview.style.background=fields.card.value;preview.style.borderRadius=Math.max(0,Math.min(32,Number(fields.radius.value)))+'px';preview.style.maxWidth=Math.max(360,Math.min(900,Number(fields.width.value)))+'px';}
 for(const f of Object.values(fields))f.addEventListener('input',paint);paint();
 button(p,'Anmeldeeinstellungen speichern',async()=>{const value={registrationEnabled:enabled.checked};for(const [k,f]of Object.entries(fields))value[k]=['radius','width','sessionHours'].includes(k)?Number(f.value):f.value;await ctx.api('/api/editor/account-settings',{revision,settings:value});ctx.status('Anmeldung aktualisiert.');await renderAccountAdmin(ctx);},ctx);
 p.append(n('p','Passkey-Prüfung, serverseitige Rechte und die 30-Tage-Namenssperre bleiben aktiv. Eigene Änderungen an der Serverlogik sind unter „Vollständiger Quellcode“ bearbeitbar, benötigen jedoch einen Build und eine Bereitstellung.'));
 const a=n('a','Kontoseite öffnen ↗');a.href='/account';a.target='_blank';a.rel='noopener';p.append(a);
}
export async function renderModeratorAdmin(ctx,q='',page=0){
 const p=ctx.panel;p.replaceChildren(n('h2','Community · Moderationsrechte'));if(!ctx.permissions.owner){p.append(n('p','Nur der Eigentümer vergibt und entzieht Moderationsrechte.'));return;}
 p.append(n('p','Moderation ist unabhängig von Entwicklerrechten. Änderungen gelten ab der nächsten Anfrage. Vergleiche vor einer Freigabe die Konto-ID; der Anzeigename ist kein Identitätsnachweis.'));
 const search=input(p,'Name oder Konto-ID',q);button(p,'Suchen',()=>renderModeratorAdmin(ctx,search.value,0),ctx);
 const data=await ctx.api('/api/editor/moderators?'+new URLSearchParams({q,page}));
 if(!data.users.length)p.append(n('p','Keine Community-Konten gefunden. Nach einer Registrierung wird ein Profil automatisch angelegt.'));
 for(const user of data.users){const card=n('div');card.className='section-card';card.append(n('h3',user.handle),n('p',user.user_id));p.append(card);if(user.role==='owner'){card.append(n('p','Eigentümer · alle Moderationsrechte'));continue;}
 const fields={};for(const right of data.rights){const label=n('label',labels[right]),f=n('input');f.type='checkbox';f.checked=user.permissions.includes(right);label.prepend(f);card.append(label);fields[right]=f;}
 button(card,'Rechte speichern',async()=>{await ctx.api('/api/editor/moderators',{userId:user.user_id,permissions:Object.keys(fields).filter(k=>fields[k].checked)});ctx.status('Moderationsrechte gespeichert.');},ctx);
 button(card,'Alle Moderationsrechte entziehen',async()=>{await ctx.api('/api/editor/moderators',{userId:user.user_id,permissions:[]});for(const f of Object.values(fields))f.checked=false;ctx.status('Alle Moderationsrechte sofort entzogen.');},ctx);
 }
 if(page)button(p,'← Vorherige Konten',()=>renderModeratorAdmin(ctx,q,page-1),ctx);if(data.more)button(p,'Weitere Konten →',()=>renderModeratorAdmin(ctx,q,page+1),ctx);
 const a=n('a','Community-Moderation öffnen ↗');a.href='/forum';a.target='_blank';a.rel='noopener';p.append(a);
}
