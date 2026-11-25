(() => {
  const peers = {
    'https://snowdesktop.julian-koeser.chatgpt.site': 'https://snowdesktop.vercel.app',
    'https://snowdesktop.vercel.app': 'https://snowdesktop.julian-koeser.chatgpt.site',
  };
  const peer = peers[location.origin];
  if (window !== window.top) return;
  const current = new URL(location.href);
  if (current.searchParams.get('snowFailover') === '1') {
    current.searchParams.delete('snowFailover');
    history.replaceState(history.state, '', current);
  }
  if (peer && navigator.serviceWorker) {
    navigator.serviceWorker.register('/failover.js').catch(() => {});
  }

  let busy = false;
  let retryAt = 0;
  const interval = 8000;
  async function pulse() {
    if (busy || document.hidden || !navigator.onLine || Date.now() < retryAt) return;
    busy = true;
    try {
      const response = await fetch('/api/sync/pulse', {
        credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw Error('Sync endpoint unavailable');
      document.getElementById('snowHostUnavailable')?.remove();
    } catch {
      retryAt = Date.now() + interval * 2;
      if (!peer || document.getElementById('snowHostUnavailable')) return;
      const notice = document.createElement('a');
      notice.id = 'snowHostUnavailable';
      notice.href = peer + (['/account', '/forum', '/editor'].includes(location.pathname) ? location.pathname : '/');
      notice.textContent = 'Andere SnowDesktop-Adresse öffnen ↗';
      notice.setAttribute('role', 'status');
      Object.assign(notice.style, {
        position: 'fixed', top: 'calc(4.5rem + env(safe-area-inset-top))', right: '0.75rem', zIndex: 2000,
        padding: '0.65rem 0.85rem', borderRadius: '0.4rem',
        background: '#1a3450', color: '#fff',
      });
      document.body.append(notice);
    } finally {
      busy = false;
    }
  }
  function reconnect() {
    retryAt = 0;
    pulse();
  }
  setInterval(pulse, interval);
  addEventListener('online', reconnect);
  document.addEventListener('visibilitychange', reconnect);
  pulse();
})();
