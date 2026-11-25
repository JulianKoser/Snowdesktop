// One device preference for the desktop, editor and sandboxed content pages.
(() => {
  const key = 'snow-color-mode';
  const root = document.documentElement;
  const valid = value => value === 'light' || value === 'dark';
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  const initial = new URLSearchParams(location.search).get('colorMode');
  let mode = valid(initial) ? initial : valid(saved) ? saved : 'light';

  function send(frame) {
    frame.contentWindow?.postMessage({type: 'snow-appearance', mode, theme: root.dataset.theme}, '*');
  }
  function apply(value, persist = false) {
    if (!valid(value)) return;
    mode = value;
    root.dataset.colorMode = mode;
    root.style.colorScheme = mode;
    if (persist) { try { localStorage.setItem(key, mode); } catch {} }
    const modern = root.dataset.theme === 'modern';
    const color = mode === 'dark' ? '#071c34' : modern ? '#246895' : '#d5dbe4';
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); }
    meta.content = color;
    document.querySelectorAll('[data-color-mode-value]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.colorModeValue === mode));
    });
    document.querySelectorAll('iframe').forEach(send);
  }
  apply(mode);
  document.addEventListener('DOMContentLoaded', () => apply(mode), {once: true});
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-color-mode-value]');
    if (button) apply(button.dataset.colorModeValue, true);
  });
  addEventListener('storage', event => {
    if (event.key === key) apply(valid(event.newValue) ? event.newValue : 'light');
  });
  addEventListener('message', event => {
    if (window !== parent && event.source === parent && event.data?.type === 'snow-appearance' && valid(event.data.mode)) {
      if (['classic', 'modern'].includes(event.data.theme)) root.dataset.theme = event.data.theme;
      apply(event.data.mode);
    }
    if (event.data?.type === 'snow-appearance-ready') {
      for (const frame of document.querySelectorAll('iframe')) {
        if (event.source === frame.contentWindow) send(frame);
      }
    }
  });
  // Sandboxed HTML has no localStorage; request its parent's current preference.
  if (window !== parent) parent.postMessage({type: 'snow-appearance-ready'}, '*');
  new MutationObserver(() => apply(mode)).observe(root, {attributes: true, attributeFilter: ['data-theme']});
})();
