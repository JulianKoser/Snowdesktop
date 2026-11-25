import { createExhibitRenderer } from './museum-models.js';
const byId = id => document.getElementById(id);
const query = new URL(location.href);
const lang = document.documentElement.lang;
const locale = byId('museum-language');
locale.closest('label').hidden = false;
let previous;
try { previous = localStorage.getItem('snow-language'); } catch { /* Storage can be disabled. */ }
if (!query.searchParams.has('lang') && previous && [...locale.options].some(opt => opt.value === previous)) {
  locale.value = previous;
  if (previous !== 'auto' && previous !== lang) {
    query.searchParams.set('lang', previous);
    location.replace(query);
  }
}
locale.addEventListener('change', () => {
  const choice = locale.value;
  try { localStorage.setItem('snow-language', choice); } catch { /* The URL still carries a manual choice. */ }
  document.cookie = 'snow-language=' + choice + '; Path=/; Max-Age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
  const next = new URL(location.href);
  if (choice === 'auto') next.searchParams.delete('lang'); else next.searchParams.set('lang', choice);
  location.assign(next);
});

const directory = byId('museum-directory');
const toggle = byId('museum-list-toggle');
const mobile = matchMedia('(max-width: 740px)');
function toggleDirectory(open) {
  directory.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}
function sizeDirectory() {
  toggle.hidden = !mobile.matches;
  toggleDirectory(!mobile.matches);
}
sizeDirectory();
mobile.addEventListener('change', sizeDirectory);
toggle.addEventListener('click', () => {
  toggleDirectory(directory.hidden);
  if (!directory.hidden) byId('museum-search').focus();
});
const search = byId('museum-search');
const filter = byId('museum-filter');
const options = [...directory.querySelectorAll('nav a')];
directory.querySelector('.filters').hidden = false;
search.value = query.searchParams.get('q') || '';
filter.value = query.searchParams.get('family') || '';
const norm = value => value.normalize('NFKC').toLocaleLowerCase(lang).trim();
function filterExhibits(updateAddress) {
  const needle = norm(search.value);
  let count = 0;
  const address = new URL(location.href);
  for (const [param,value] of [['q',search.value],['family',filter.value]]) {
    if (value) address.searchParams.set(param,value); else address.searchParams.delete(param);
  }
  if (updateAddress) history.replaceState(null,'',address);
  for (const link of options) {
    const matches = (!filter.value || link.dataset.category === filter.value) && norm(link.dataset.search).includes(needle);
    link.hidden = !matches;
    if (matches) count++;
    const url = new URL(link.href);
    for (const parameter of ['lang','q','family']) {
      if (address.searchParams.has(parameter)) url.searchParams.set(parameter,address.searchParams.get(parameter));
      else url.searchParams.delete(parameter);
    }
    link.href = url.pathname + url.search;
  }
  directory.querySelector('.no-results').hidden = count !== 0;
}
search.addEventListener('input', () => filterExhibits(true));
filter.addEventListener('change', () => filterExhibits(true));
filterExhibits(false);

const figure = byId('museum-model');
if (figure) installTurntable(figure);
function installTurntable(figure) {
  const stage = figure.querySelector('.stage');
  const spin = byId('museum-spin');
  const slider = byId('museum-angle');
  const degree = figure.querySelector('output');
  figure.querySelector('.rotation-controls').hidden = false;
  const initial = figure.dataset.model === 'wii' ? 335 : 345;
  const canvas = stage.querySelector('canvas');
  const draw = canvas && createExhibitRenderer(canvas, figure.dataset.model);
  let yaw = initial;
  let moving = false;
  let lastTime = null;
  let frame = 0;
  let visible = true;
  let drag = null;
  const format = new Intl.NumberFormat(lang,{maximumFractionDigits:0});
  function setAngle(value) {
    yaw = ((Number(value) % 360) + 360) % 360;
    if (draw) draw(yaw);
    const shown = Math.floor(yaw);
    stage.style.setProperty('--yaw', yaw.toFixed(2) + 'deg');
    slider.value = String(shown);
    degree.textContent = format.format(shown) + '°';
    slider.setAttribute('aria-valuetext',degree.textContent);
  }
  function syncMotion() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = null;
    if (moving && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(time) {
    if (lastTime !== null) setAngle(yaw + Math.min(time-lastTime,100)*0.025);
    lastTime = time;
    frame = requestAnimationFrame(tick);
  }
  function setMoving(value) {
    moving = value;
    spin.textContent = moving ? spin.dataset.pause : spin.dataset.play;
    syncMotion();
  }
  setAngle(initial);
  spin.addEventListener('click', () => setMoving(!moving));
  byId('museum-reset').addEventListener('click', () => { setMoving(false); setAngle(initial); });
  slider.addEventListener('input', () => { setMoving(false); setAngle(slider.value); });
  document.addEventListener('visibilitychange', syncMotion);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    syncMotion();
  }).observe(stage);
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = {x:e.clientX, angle:yaw, id:e.pointerId};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId || Math.abs(e.clientX-drag.x)<2) return;
    if (moving) setMoving(false);
    setAngle(drag.angle+(e.clientX-drag.x)*0.75);
  });
  stage.addEventListener('lostpointercapture', () => { drag = null; });
  stage.addEventListener('pointercancel', () => { drag = null; });
}
