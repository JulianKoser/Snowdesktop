import {browserSupportsWebAuthn, startAuthentication, startRegistration} from '@simplewebauthn/browser';
import {accountLocaleCatalog, accountText} from './account-strings.js';
import {localizedServerError, readLanguageChoice, saveLanguageChoice} from './language-choice.js';
import {LANGUAGES} from './model.js';

// MARK: Local preferences and the server-rendered account form
const byId = id => document.getElementById(id);
const language = document.documentElement.lang.split('-')[0];
const catalog = accountLocaleCatalog(language);
const t = (key, values) => accountText(key, language, values);
const translated = message => catalog[message] || window.snowTranslate?.(message) || message;
const dateTime = new Intl.DateTimeFormat(language, {dateStyle:'medium', timeStyle:'short'});
const formatDate = value => dateTime.format(new Date(value));
const preview = document.body.hasAttribute('data-account-preview');
const supported = browserSupportsWebAuthn();
let initialized = false;
let account, busy = false, relatedBlocked = false, relatedSession = false;
let localPasskeys = false, receiptThrough = 0, requestVersion = 0;
try {
  const mode=sessionStorage.getItem('snow-reauth-related');
  relatedSession=['former-vercel','former-work'].includes(mode)?mode:mode==='1';
} catch {}
const cacheRelated = active => {
  relatedSession = active;
  try {
    if (active) sessionStorage.setItem('snow-reauth-related',active===true?'1':active);
    else sessionStorage.removeItem('snow-reauth-related');
  } catch {}
};

for (const element of document.querySelectorAll('[data-account-text]')) {
  element.textContent = t(element.dataset.accountText);
}
const selector = byId('accountLanguage');
selector.ariaLabel = t('language');
selector.replaceChildren(new Option(t('auto'),'auto'), ...Object.entries({...LANGUAGES, th:'ไทย'}).map(([code,name]) => new Option(name,code)));
selector.value = readLanguageChoice();
selector.onchange = () => {
  const code = selector.value, url = new URL(location.href);
  saveLanguageChoice(code);
  if (code === 'auto') url.searchParams.delete('lang');
  else url.searchParams.set('lang',code);
  location.assign(url.href);
};

function sectionFor(id,key) {
  const button = byId(id);
  const group = button.closest('.account-action');
  if (group && !group.querySelector('h2,h3,h4')) group.prepend(make('h2',t(key)));
  return group;
}
sectionFor('login','signin');
const registrationPanel = sectionFor('register','signup');
for (const p of byId('authActions').querySelectorAll('p')) {
  const value = p.textContent.trim();
  if (catalog[value]) p.textContent = catalog[value];
  else if (value.includes('Face ID') && /keine Gesichtsdaten|keine biometrischen Daten/.test(value)) p.textContent = t('explainPhone');
}
const recoverEffect = make('p',t('recoverEffect'),'small');
byId('recoverForm').before(recoverEffect);
let activationToken = new URLSearchParams(location.hash.slice(1)).get('snow-domain-token');
if (activationToken) {
  history.replaceState(null,'',location.pathname+location.search);
  if (/^[a-f0-9]{64}$/.test(activationToken)) {
    byId('domainActivation').hidden = false;
    byId('domainTarget').textContent = t('domainTarget',{host:location.origin});
  } else activationToken = null;
}
function make(tag,text,className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function status(message,kind = 'info') {
  const node = byId('status');
  node.textContent = message;
  node.dataset.kind = kind;
  node.hidden = !message;
}
function controls() {
  const nameLocked = account?.nameChangeAvailableAt > Date.now();
  byId('accountProgress').hidden = !busy;
  byId('authActions').setAttribute('aria-busy',String(busy));
  byId('profileName').disabled = nameLocked;
  for (const button of document.querySelectorAll('button')) {
    button.disabled = (button.hasAttribute('data-former-key')&&(!supported||relatedBlocked)) || busy || !initialized || preview || button.hasAttribute('data-unavailable') ||
      (button.id === 'saveProfile' && nameLocked) ||
      (['login','register','add','reauth','relatedLogin','recoverSubmit'].includes(button.id) && (!supported || relatedBlocked));
  }
}
async function api(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),20000);
  try {
    const options = {credentials:'same-origin',cache:'no-store',signal:controller.signal};
    if (body !== undefined) Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const response = await fetch('/api/auth/'+path,options);
    let result;
    try { result = await response.json(); } catch { throw Error(t('serverError')); }
    if (!response.ok) throw Error(await localizedServerError(result.error,language,t('serverError')));
    return result;
  } finally { clearTimeout(timer); }
}
function showError(error) {
  const names = {NotAllowedError:'authCanceled',AbortError:'timeout',SecurityError:'authOrigin',TypeError:'serverError'};
  status(names[error.name] ? t(names[error.name]) : (error.message || t('serverError')),'error');
}
async function run(operation) {
  if (busy || !initialized || preview) return;
  busy = true;
  controls();
  try { await operation(); } catch (error) { showError(error); }
  finally { busy = false; controls(); }
}
function actionButton(label,action) {
  const button = make('button',label);
  button.type = 'button';
  button.onclick = () => run(action);
  return button;
}
function clearSecret() {
  byId('codeOutput').value = '';
  byId('codeOrigin').textContent = '';
  byId('recoveryCard').hidden = true;
}
function clearPrivate() {
  clearSecret();
  for (const id of ['accountName','accountId','role','recoveryHint','backupHint','nameCooldown','sessionDuration','deletionHint','unreadCount']) byId(id).textContent = '';
  for (const id of ['profileName','deleteConfirmation','recoveryInput']) byId(id).value = '';
  for (const id of ['credentials','sessions','securityEvents']) byId(id).replaceChildren();
  byId('signedin').hidden = true;
  receiptThrough = 0;
}

// MARK: Device names, active sessions and notifications
function renderDevices(data) {
  const list = byId('credentials');
  list.replaceChildren();
  data.credentials.forEach((credential,index) => {
    const title = credential.label || t('passkey',{number:index+1});
    const card = make('section',undefined,'credential');
    const heading = make('h3',title);
    heading.translate = false;
    card.append(heading,make('p',t('created',{date:formatDate(credential.created_at)}),'small'));
    if (credential.last_used_at) card.append(make('p',t('used',{date:formatDate(credential.last_used_at)}),'small'));
    const labelForm = make('form',undefined,'key-edit');
    labelForm.hidden = true;
    const label = make('label',t('keyName')), input = make('input');
    input.type = 'text'; input.maxLength = 48; input.required = true; input.autocomplete = 'off';
    input.id = 'credential-label-'+index; label.htmlFor = input.id;
    const save = make('button',t('save')); save.type = 'submit';
    const cancel = make('button',t('cancel')); cancel.type = 'button';
    const rename = make('button',t('rename')); rename.type = 'button'; rename.setAttribute('aria-expanded','false');
    rename.setAttribute('aria-controls','credential-form-'+index); labelForm.id = 'credential-form-'+index;
    const toggle = open => {
      labelForm.hidden = !open; rename.setAttribute('aria-expanded',String(open));
      if (open) { input.value = credential.label || ''; input.focus(); }
      else rename.focus();
    };
    rename.onclick = () => toggle(labelForm.hidden); cancel.onclick = () => toggle(false);
    labelForm.append(label,input,save,cancel);
    labelForm.onsubmit = event => {
      event.preventDefault();
      const name = input.value.trim();
      if (!name) { input.focus(); return; }
      run(async () => {
        await reauthenticate();
        await api('credential/name',{id:credential.id,label:name});
        await load(); status(t('saved'));
      });
    };
    const remove = actionButton(t('remove'),async () => {
      if (!confirm(t('confirmKey',{name:title}))) return;
      await reauthenticate(); await api('credential/revoke',{id:credential.id}); await load();
    });
    if (data.credentials.length === 1) { remove.setAttribute('data-unavailable',''); remove.title = t('lastKey'); }
    const actions = make('div',undefined,'action-row'); actions.append(rename,remove);
    card.append(actions,labelForm); list.append(card);
  });
}
function renderSessions(data) {
  byId('sessions').replaceChildren(...data.sessions.map(session => {
    const card = make('section',undefined,'credential');
    card.append(make('h3',t(session.current?'currentSession':'otherSession')),
      make('p',session.device||t('unknownDevice'),'small'),make('p',session.origin,'small'),make('p',t('sessionTime',{start:formatDate(session.createdAt),end:formatDate(session.expiresAt)}),'small'));
    if (!session.current) card.append(actionButton(t('revokeSession'),async () => {
      await reauthenticate(); await api('session/revoke',{id:session.id}); await load();
    }));
    return card;
  }));
}
const eventLabels = {
  login:'loginEvent',reauthenticated:'reauthEvent','account-created':'accountCreated','passkey-added':'keyAdded','session-revoked':'signedOut',
  'passkey-revoked':'keyRevoked','passkey-renamed':'keyRenamed','credential-named':'keyRenamed',logout:'signedOut','logout-all':'signedOutAll',
  'recovery-issued':'recoveryIssued','recovery-code-issued':'recoveryIssued','account-recovered':'recovered','recovery-used':'recovered',
  'session-revoked':'signedOut','profile-renamed':'nameSaved'
};
function renderEvents(events = []) {
  let unread = 0;
  receiptThrough = 0;
  const list = byId('securityEvents'); list.replaceChildren();
  for (const event of events) {
    const isUnread = event.read === false || event.read === 0;
    if (isUnread) { unread++; receiptThrough = Math.max(receiptThrough,Number(event.id) || 0); }
    const item = make('div',undefined,'event-entry'); item.dataset.unread = String(isUnread);
    const stamp = make('time',formatDate(event.created_at)); stamp.dateTime = new Date(event.created_at).toISOString();
    item.append(make('strong',t(eventLabels[event.action] || 'description')),stamp);
    list.append(item);
  }
  if (!events.length) list.append(make('p',t('noEvents'),'small'));
  const badge = byId('unreadCount'); badge.hidden = !unread; badge.textContent = unread ? t('unread',{count:unread}) : '';
  byId('markRead').hidden = !receiptThrough;
}
async function load() {
  const version = ++requestVersion;
  const data = await api('account');
  if (version !== requestVersion) return;
  if (preview) data.user = null;
  if (!data.user || account?.user?.id !== data.user.id) clearPrivate();
  account = data; localPasskeys = data.localPasskeys === true;
  const settings = data.settings || {};
  const useSetting = (value,original,fallback) => value && value !== original ? translated(value) : fallback;
  byId('accountHeading').textContent = data.user ? t('settings') : useSetting(settings.title,'Dein SnowDesktop.','SnowSecure');
  byId('accountIntro').textContent = data.user ? t('settingsIntro') : useSetting(settings.intro,'Ein Passkey. Kein Passwort. Keine E-Mail nötig.',t('intro'));
  byId('login').textContent = useSetting(settings.loginLabel,'Mit Passkey anmelden',t('login'));
  byId('register').textContent = useSetting(settings.registerLabel,'Passkey erstellen',t('register'));
  const canRegister = settings.registrationEnabled !== false || data.owner;
  byId('register').hidden = !canRegister;
  if (registrationPanel && !registrationPanel.contains(byId('login'))) registrationPanel.hidden = !canRegister;
  for (const key of ['accent','background','card']) if (/^#[\da-f]{6}$/i.test(settings[key] || '')) document.documentElement.style.setProperty('--account-'+key,settings[key]);
  for (const key of ['width','radius']) if (Number.isFinite(settings[key])) document.documentElement.style.setProperty('--account-'+key,settings[key]+'px');
  byId('signedout').hidden = !!data.user; byId('signedin').hidden = !data.user;
  byId('relatedLogin').hidden = !localPasskeys;
  byId('relatedLogin').textContent = t(location.origin === data.primaryOrigin?'vercelKey':'workKey');
  if(localPasskeys&&['https://snowdesktop.vercel.app','https://snowdesktop.julian-koeser.chatgpt.site'].includes(location.origin)&&!byId('formerKeys')){
    const details=document.createElement('details'),summary=document.createElement('summary');
    details.id='formerKeys';summary.textContent=t('oldKeys');details.append(summary);
    for(const [mode,label] of [['former-work','Work'],['former-vercel','Vercel']]){
      const button=document.createElement('button');button.type='button';button.dataset.formerKey=mode;
      button.textContent=label;button.onclick=()=>run(()=>login(mode));details.append(button);
    }
    byId('relatedLogin').after(details);
  }
  const related = !localPasskeys && location.origin !== data.primaryOrigin;
  relatedBlocked = !data.trustedOrigin;
  if (related && supported && typeof PublicKeyCredential.getClientCapabilities === 'function') {
    try { const capabilities = await PublicKeyCredential.getClientCapabilities(); if (capabilities.relatedOrigins === false) relatedBlocked = true; } catch {}
  }
  byId('primarySignIn').href = data.primaryOrigin+'/account'; byId('primarySignIn').hidden = !related;
  byId('domainSupport').hidden = !related;
  byId('domainSupport').textContent = !data.trustedOrigin ? t('notTrusted') : relatedBlocked ? t('unsupportedRelated') : t('trusted',{host:data.rpID});
  status(data.user ? t('signedIn') : '');
  if (preview) status(t('preview'));
  else if (!supported) status(t('useHttps'),'error');
  if (data.user) {
    byId('accountName').textContent = data.user.name; byId('profileName').value = data.user.name;
    byId('nameCooldown').textContent = data.nameChangeAvailableAt > Date.now() ? t('nameLock',{date:formatDate(data.nameChangeAvailableAt)}) : t('publicName');
    byId('backupHint').textContent = t(data.credentials.length < 2 ? 'backupOne':'backupSeveral');
    const visitor = data.user.role === 'visitor';
    byId('deleteControls').hidden = !visitor; byId('deletionHint').textContent = t(visitor?'deleteFresh':'deleteProtected');
    byId('accountId').textContent = t('accountId',{id:data.user.id});
    byId('role').textContent = t(['visitor','editor','publisher','owner'].includes(data.user.role)?data.user.role:'visitor');
    byId('sessionDuration').textContent = t('sessionHint',{minutes:data.idleMinutes,hours:visitor?settings.sessionHours:Math.min(settings.sessionHours,1)});
    renderDevices(data); renderSessions(data); renderEvents(data.securityEvents);
    byId('issueRecovery').hidden = !visitor;
    byId('issueRecovery').textContent = t(data.recovery?.configured?'reissue':'issueCode');
    byId('recoveryHint').textContent = visitor ? t(data.recovery?.configured?'issuedHelp':'issueHelp',{host:data.recovery?.origin || location.origin}) : t('privilegedHelp');
  }
  initialized = true;
  controls();
}

// MARK: Passkey ceremonies and authenticated actions
async function reauthenticate() {
  const related = localPasskeys && relatedSession;
  const optionsJSON = await api('login/options',{reauth:true,related});
  await api('login/verify',{...await startAuthentication({optionsJSON}),related});
}
// MARK: Explicit passkey confirmation and session verification
const authMessage = (de,en) => language === 'de' ? de : en;
async function confirmSession(expectedId) {
  const confirmed = await api('account');
  if (!confirmed.user?.id || (expectedId && confirmed.user.id !== expectedId)) {
    throw Error(authMessage('Passkey bestätigt, aber keine gültige Sitzung erhalten. Bitte erneut anmelden.','Passkey confirmed, but no valid session was received. Please sign in again.'));
  }
  return confirmed;
}
function redirectHome() {
  status(authMessage('Erfolgreich angemeldet. Startseite wird geöffnet …','Signed in. Opening home …'));
  if(window.top!==window){try{window.top.location.assign('/');return}catch{}}
  location.replace('/');
}
async function login(related = false) {
  status(authMessage('Bitte Passkey auf deinem Gerät bestätigen.','Confirm the passkey on your device.'));
  const optionsJSON = await api('login/options',{related});
  const response = await startAuthentication({optionsJSON});
  status(authMessage('Passkey wird geprüft …','Verifying passkey …'));
  const result = await api('login/verify',{...response,related});
  if (!result.ok) throw Error(t('serverError'));
  await confirmSession(result.id);
  cacheRelated(related);
  redirectHome();
}
async function register() {
  const adding = !!account?.user;
  if (adding) await reauthenticate();
  status(authMessage('Bitte Passkey auf deinem Gerät erstellen.','Create the passkey on your device.'));
  const optionsJSON = await api('register/options',{});
  const response = await startRegistration({optionsJSON});
  status(authMessage('Passkey wird gespeichert …','Saving passkey …'));
  const result = await api('register/verify',response);
  if (!result.ok || !result.id) throw Error(t('serverError'));
  await confirmSession(result.id);
  cacheRelated(false);
  if (adding) { await load(); status(t('keyAdded')); } else redirectHome();
}
const bind = (id,operation) => byId(id).onclick = () => run(operation);
const bindForm = (id,operation) => byId(id).onsubmit = event => { event.preventDefault(); run(operation); };
bind('login',() => login(false)); bind('relatedLogin',() => login(true)); bind('register',register); bind('add',register);
bind('reauth',async () => { await reauthenticate(); await load(); status(t('fresh')); });
bindForm('profileForm',async () => {
  const name = byId('profileName').value;
  await reauthenticate(); await api('profile',{name}); await load(); status(t('nameSaved'));
});
bind('logout',async () => { await api('logout',{}); cacheRelated(false); await load(); });
bind('logoutAll',async () => {
  if (!confirm(t('confirmAll'))) return;
  await api('logout-all',{}); cacheRelated(false); await load();
});
bind('markRead',async () => {
  const throughId = receiptThrough;
  if (!throughId) return;
  await api('security/read',{throughId});
  renderEvents((await api('account')).securityEvents);
});
bind('issueRecovery',async () => {
  if (account?.recovery?.configured && !confirm(t('replaceConfirm'))) return;
  clearSecret(); await reauthenticate();
  const result = await api('recovery/issue',{});
  if (typeof result.code !== 'string' || !result.code) throw Error(t('serverError'));
  account.recovery = {configured:true,origin:result.origin};
  byId('issueRecovery').textContent = t('reissue');
  byId('recoveryHint').textContent = t('issuedHelp',{host:result.origin});
  byId('codeOrigin').textContent = result.origin;
  byId('codeOutput').value = result.code; byId('recoveryCard').hidden = false;
  byId('codeOutput').focus(); status(t('recoveryIssued'));
});
bind('copyCode',async () => {
  const input = byId('codeOutput');
  if (!input.value) return;
  try { await navigator.clipboard.writeText(input.value); status(t('copied')); }
  catch { input.focus(); input.select(); status(t('selected')); }
});
bind('hideCode',async () => { clearSecret(); byId('issueRecovery').focus(); });
byId('backupPanel').addEventListener('toggle',() => { if (!byId('backupPanel').open) clearSecret(); });
function download(content,type,filename) {
  const url = URL.createObjectURL(new Blob([content],{type})), anchor = make('a');
  anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url),10000);
}
bind('downloadCode',async () => {
  const code = byId('codeOutput').value;
  if (code) download('SnowSecure\n'+byId('codeOrigin').textContent+'\n'+code+'\n','text/plain;charset=utf-8','snowid-recovery-'+location.hostname+'.txt');
});
bindForm('recoverForm',async () => {
  const input = byId('recoveryInput'), code = input.value.trim();
  if (!code) return;
  const optionsJSON = await api('recovery/options',{code});
  const response = await startRegistration({optionsJSON});
  const recovered = await api('recovery/verify',response);
  await confirmSession(recovered.id);
  input.value = ''; cacheRelated(false); redirectHome();
});
bind('exportData',async () => {
  await reauthenticate(); const result = await api('export',{});
  download(JSON.stringify(result,null,2),'application/json','snowdesktop-account.json'); await load(); status(t('exportReady'));
});
bindForm('deleteForm',async () => {
  const confirmation = byId('deleteConfirmation').value;
  if (confirmation !== 'KONTO LÖSCHEN') throw Error(t('deletePrompt'));
  await reauthenticate(); await api('delete',{confirmation}); await load(); status(t('deleted'));
});
bind('activateDomain',async () => {
  await api('domain/activate',{token:activationToken}); activationToken = null;
  byId('domainActivation').hidden = true; await load(); status(t('saved'));
});

// Revalidate on return. While the account page is open, refresh only notifications
// after real interaction so an unattended tab cannot keep a session alive.
let lastInteraction = 0, refreshing = false;
for (const event of ['pointerdown','keydown']) addEventListener(event,() => { lastInteraction = Date.now(); },{passive:true});
async function refreshAlerts() {
  if (!account?.user || busy || refreshing || document.hidden || preview || Date.now()-lastInteraction > 30000) return;
  refreshing = true;
  const version = requestVersion, currentId = account.user.id;
  try {
    const result = await api('account');
    if (version !== requestVersion || busy || document.hidden) return;
    if (result.user?.id !== currentId) { clearPrivate(); await load(); return; }
    renderEvents(result.securityEvents);
  } catch {} finally { refreshing = false; }
}
setInterval(refreshAlerts,20000);
addEventListener('pagehide',() => { requestVersion++; clearPrivate(); account = null; });
addEventListener('pageshow',event => { if (event.persisted) load().catch(showError); });
controls(); load().catch(showError);
