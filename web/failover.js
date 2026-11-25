// MARK: Send ordinary page visits to the other published host during an outage.
const peers = {
  'https://snowdesktop.julian-koeser.chatgpt.site': 'https://snowdesktop.vercel.app',
  'https://snowdesktop.vercel.app': 'https://snowdesktop.julian-koeser.chatgpt.site',
};
const publicPaths = new Set(['/', '/account', '/account/', '/forum', '/forum/', '/editor', '/editor/']);
const unavailable = new Set([502, 503, 504]);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const peer = peers[self.location.origin];
  if (!peer || url.origin !== self.location.origin || url.search ||
      !publicPaths.has(url.pathname) || request.method !== 'GET' ||
      request.mode !== 'navigate' || request.destination !== 'document') return;
  event.respondWith(navigate(request, peer + url.pathname + '?snowFailover=1'));
});

async function navigate(request, alternate) {
  try {
    const response = await fetch(request, {signal: AbortSignal.timeout(8000)});
    if (!unavailable.has(response.status)) return response;
  } catch {}
  return Response.redirect(alternate, 302);
}
