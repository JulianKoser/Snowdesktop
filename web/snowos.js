import { localizedServerError } from './language-choice.js';
import { setupPanelLocale } from './snowos-locale.js';
import { modelCatalog } from './snowos-models.js';

const el = id => document.getElementById(id);
const views = ['apple-collection', 'time-machine', 'snowos-update'];
const buttons = [...document.querySelectorAll('[data-view]')];
const read = async path => {
  const response = await fetch(path, { credentials:'same-origin', cache:'no-store' });
  return response.ok ? response.json() : {};
};
const [session, account] = await Promise.all([
  read('/api/session').catch(() => ({})),
  read('/api/auth/account').catch(() => ({}))
]);
const { t, language } = await setupPanelLocale(session.visitorLocale);
const canDevelop = Boolean(session.owner || session.canEdit);
const signedIn = Boolean(account.user?.id);
let nextBefore = null;
let collectionGeneration = 0;
let searchGeneration = 0;
const status = message => { el('message').textContent = message; };
const date = new Intl.DateTimeFormat(language, { dateStyle:'medium' });

async function api(url, method = 'GET', data) {
  const response = await fetch(url, { method, credentials:'same-origin', cache:'no-store',
    headers: data ? {'Content-Type':'application/json'} : {},
    body: data ? JSON.stringify(data) : undefined });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const message = await localizedServerError(problem?.error,language,'');
    throw Object.assign(new Error(message), {status:response.status, serverMessage:message});
  }
  return response.status === 204 ? {} : response.json();
}
function errorMessage(error) {
  const keys = { 400:'invalid', 401:'signIn', 403:'denied', 404:'missing', 409:'retry', 422:'invalid' };
  return error.serverMessage || t(keys[error.status] || 'retry');
}
function productLabel(raw) {
  return String(raw || '').replace(/\((\d+)\. Generation\)/g, (_, n) => '(' + t('generation', { n }) + ')');
}
function fillModels() {
  const models = modelCatalog[el('family').value] || [];
  el('catalogModel').replaceChildren(new Option(t('pickHint'), ''), ...models.map(model => new Option(productLabel(model), model)));
  el('catalogModel').value = models.includes(el('model').value) ? el('model').value : '';
}
function resetSearch() {
  searchGeneration++;
  el('imageResults').replaceChildren();
  el('imageStatus').textContent = '';
  el('findModelImages').disabled = false;
}
function clearForm() {
  el('deviceForm').reset();
  el('editId').value = '';
  resetSearch();
  fillModels();
}
function openDevice(item) {
  resetSearch();
  const fields = { editId:'id', family:'device_family', model:'model', nickname:'nickname', year:'purchase_year', notes:'notes', photo:'image_url', visibility:'visibility' };
  for (const [id, key] of Object.entries(fields)) el(id).value = item[key] ?? '';
  fillModels();
  el('model').focus();
}
function httpsUrl(raw) {
  try { const url = new URL(raw); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
}
function renderDevice(item) {
  const card = document.createElement('article');
  card.className = 'device';
  const title = document.createElement('h3');
  title.textContent = productLabel(item.model);
  const details = document.createElement('p');
  const family = item.device_family === 'Sonstiges' ? t('other') : item.device_family;
  details.textContent = [family, item.purchase_year, item.nickname].filter(Boolean).join(' · ');
  const note = document.createElement('p');
  note.textContent = item.notes || '';
  card.append(title, details, note);
  const url = httpsUrl(item.image_url);
  if (url) {
    const image = document.createElement('img');
    image.src = url;
    image.alt = t('deviceImage');
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    card.append(image);
  }
  const actions = document.createElement('div');
  actions.className = 'row';
  const edit = document.createElement('button');
  edit.type = 'button'; edit.textContent = t('edit');
  edit.addEventListener('click', () => openDevice(item));
  const remove = document.createElement('button');
  remove.type = 'button'; remove.textContent = t('remove');
  remove.addEventListener('click', async () => {
    if (!confirm(t('confirmRemove', { model: item.model }))) return;
    remove.disabled = true;
    try {
      await api('/api/snow-collection', 'DELETE', { id: item.id });
      if (el('editId').value === item.id) clearForm();
      status(t('deleted'));
      await loadDevices();
    } catch (error) { status(errorMessage(error)); }
    finally { remove.disabled = false; }
  });
  actions.append(edit, remove);
  card.append(actions);
  return card;
}
async function loadDevices() {
  const generation = ++collectionGeneration;
  const items = el('devices');
  items.textContent = t('loading');
  try {
    const data = await api('/api/snow-collection');
    if (generation !== collectionGeneration) return;
    if (!Array.isArray(data.items)) throw new Error();
    items.replaceChildren(...data.items.map(renderDevice));
    if (!data.items.length) items.textContent = t('emptyDevices');
  } catch (error) { if (generation === collectionGeneration) items.textContent = errorMessage(error); }
}
el('deviceForm').addEventListener('submit', async event => {
  event.preventDefault();
  const id = el('editId').value;
  const photo = el('photo').value.trim();
  if (photo && !httpsUrl(photo)) { status(t('invalid')); el('photo').focus(); return; }
  el('save').disabled = true;
  const item = { device_family: el('family').value, model: el('model').value.trim(),
    nickname: el('nickname').value.trim(), purchase_year: el('year').value ? Number(el('year').value) : null,
    notes: el('notes').value, image_url: photo || null, visibility: el('visibility').value };
  if (id) item.id = id;
  try {
    await api('/api/snow-collection', id ? 'PUT' : 'POST', item);
    clearForm(); status(t('saved')); await loadDevices();
  } catch (error) { status(errorMessage(error)); }
  finally { el('save').disabled = false; }
});
async function searchImages() {
  resetSearch();
  const generation = searchGeneration;
  const model = el('model').value.trim();
  const info = el('imageStatus');
  if (!model) { info.textContent = t('chooseFirst'); return; }
  info.textContent = t('searching');
  el('findModelImages').disabled = true;
  try {
    const params = new URLSearchParams({action:'query',generator:'search',gsrsearch:'filetype:bitmap '+model+' Apple',gsrnamespace:'6',gsrlimit:'12',prop:'imageinfo',iiprop:'url|mime',iiurlwidth:'240',format:'json',origin:'*'});
    const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params, { referrerPolicy:'no-referrer' });
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (generation !== searchGeneration) return;
    const pages = Object.values(result.query?.pages || {});
    const images = [];
    for (const page of pages) {
      const file = page.imageinfo?.[0];
      if (!file || !['image/jpeg','image/png','image/webp'].includes(file.mime) || !httpsUrl(file.thumburl) || !httpsUrl(file.url)) continue;
      const button = document.createElement('button'); button.type = 'button';
      button.setAttribute('aria-pressed','false');
      const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.src = file.thumburl;
      const label = document.createElement('small'); label.textContent = String(page.title || '').replace(/^File:/,'');
      button.append(img,label);
      button.addEventListener('click', () => {
        for (const image of images) image.setAttribute('aria-pressed', String(image === button));
        el('photo').value = file.url; info.textContent = t('selectedImage');
      });
      images.push(button);
    }
    el('imageResults').replaceChildren(...images);
    info.textContent = t(images.length ? 'selectResult' : 'noImage');
  } catch { if (generation === searchGeneration) info.textContent = t('searchFail'); }
  finally { if (generation === searchGeneration) el('findModelImages').disabled = false; }
}
async function loadVersions(more) {
  const button = el(more ? 'moreVersions' : 'loadVersions');
  button.disabled = true;
  if (!more) { nextBefore = null; el('versions').textContent = t('loading'); el('moreVersions').hidden = true; }
  try {
    const url = new URL('/api/editor/versions', location.origin);
    if (more && nextBefore !== null) url.searchParams.set('before', String(nextBefore));
    const data = await api(url);
    if (!more) el('versions').replaceChildren();
    const kinds = {draft:'draft',publish:'published',initial:'initial'};
    for (const version of data.versions || []) {
      const row = document.createElement('div'); row.className='entry';
      const time = version.created_at ? new Date(version.created_at) : null;
      const timestamp = time && Number.isFinite(time.getTime()) ? date.format(time) : '';
      const kind = kinds[version.kind];
      row.textContent = [t('revision', {number:version.revision}), kind ? t(kind) : version.kind, timestamp].filter(Boolean).join(' · ');
      el('versions').append(row);
    }
    if (!el('versions').childElementCount) el('versions').textContent = t('noVersions');
    nextBefore = data.nextBefore ?? null; el('moreVersions').hidden = nextBefore === null;
  } catch(error) { if (!more) el('versions').textContent = errorMessage(error); else status(errorMessage(error)); }
  finally { button.disabled = false; }
}
async function checkHealth() {
  el('check').disabled = true;
  el('health').textContent = t('checking');
  const start = performance.now();
  try {
    const [health, content] = await Promise.allSettled([api('/api/health'),api('/api/content')]);
    const serverOK = health.status === 'fulfilled' && health.value?.ok === true;
    const contentOK = content.status === 'fulfilled' && !!content.value?.config;
    el('health').textContent = serverOK && contentOK ? t('healthy', { ms:Math.round(performance.now() - start) }) : t('partial');
    el('checks').textContent = [t('system'), t(serverOK ? 'online' : 'offline'), t('content'), t(contentOK ? 'online' : 'offline')].join(' · ');
  } finally { el('check').disabled = false; }
}
function view(requested) {
  const current = views.includes(requested) && (canDevelop || requested === 'apple-collection') ? requested : 'apple-collection';
  for (const name of views) el(name).hidden = name !== current;
  for (const button of buttons) {
    button.hidden = button.dataset.view !== 'apple-collection' && !canDevelop;
    if (button.dataset.view === current) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  const url = new URL(location.href); url.searchParams.set('view',current);
  history.replaceState(null,'',url);
  if (current === 'apple-collection' && signedIn) void loadDevices();
  if (current === 'snowos-update') void checkHealth();
}
el('family').addEventListener('change', () => { fillModels(); resetSearch(); });
el('catalogModel').addEventListener('change', () => { if (el('catalogModel').value) el('model').value = el('catalogModel').value; resetSearch(); });
el('model').addEventListener('input', () => { el('catalogModel').value = el('model').value; resetSearch(); });
el('reset').addEventListener('click', clearForm);
el('findModelImages').addEventListener('click', searchImages);
el('loadVersions').addEventListener('click', () => loadVersions(false));
el('moreVersions').addEventListener('click', () => loadVersions(true));
el('check').addEventListener('click', checkHealth);
for (const button of buttons) button.addEventListener('click', () => view(button.dataset.view));
el('deviceForm').hidden = el('savedPanel').hidden = !signedIn;
el('signIn').hidden = signedIn;
if (!signedIn) status(t('signIn'));
fillModels();
view(new URLSearchParams(location.search).get('view'));
