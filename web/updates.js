import { setupPanelLocale } from './snowos-locale.js';

const el = id => document.getElementById(id);
const { language, t } = await setupPanelLocale();
const legacy = 'Bestehende Vercel-Version; Konto, SnowOS und Apple-Sammlung. Keine Behauptung über vollständig getestete Authentifizierung oder Work-Synchronisierung.';
async function refresh() {
  el('refresh').disabled = true;
  el('state').textContent = t('checking');
  try {
    const response = await fetch('/api/release-history', { cache:'no-store', credentials:'same-origin' });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!data.release || !Array.isArray(data.history)) throw new Error();
    el('state').textContent = t('active', { version: data.release });
    const lines = data.history.map(entry => {
      const paragraph = document.createElement('p');
      const localized = entry.translations?.[language] ?? entry.note?.[language];
      const text = localized ?? (entry.note === legacy ? t('legacyRelease') : (typeof entry.note === 'string' ? entry.note : ''));
      paragraph.textContent = [entry.version, text].filter(Boolean).join(' — ');
      return paragraph;
    });
    el('history').replaceChildren(...lines);
    if (!lines.length) el('history').textContent = t('noHistory');
    const maintenance = data.maintenance;
    const percentage = maintenance?.percent;
    const running = maintenance?.active === true;
    el('bar').hidden = !running;
    if (running && typeof percentage === 'number' && percentage >= 0 && percentage <= 100) {
      el('bar').value = percentage;
      el('progress').textContent = t('percent', { percent: new Intl.NumberFormat(language).format(percentage) });
    } else {
      el('bar').removeAttribute('value');
      el('progress').textContent = t(running ? 'inProgress' : 'idle');
    }
  } catch {
    el('state').textContent = t('statusUnavailable');
    el('bar').hidden = true;
    el('history').textContent = t('retry');
    el('progress').textContent = t('statusUnavailable');
  } finally { el('refresh').disabled = false; }
}
async function showEditor() {
  try {
    const response = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) return;
    const access = await response.json();
    el('editor').hidden = !(access.canEdit || access.owner);
  } catch {}
}
el('refresh').addEventListener('click', refresh);
void showEditor();
void refresh();
