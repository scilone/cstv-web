// Garde l'application (jamais le catalogue ni les affiches) pour l'ouvrir hors connexion.
const CACHE = 'cstv-alpha';
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), page = await fetch('./', {cache: 'no-store'}), html = await page.clone().text();
  await cache.put('./', page);
  await cache.addAll([...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m => m[1]));
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), root = new URL('./', self.registration.scope);
  // L'API du compte n'est jamais mise en cache : elle porte la session et des données privées.
  if (e.request.method !== 'GET' || !url.href.startsWith(root.href) || url.pathname.startsWith('/v1/')) return;
  const asset = url.pathname.includes('/assets/') || url.pathname.includes('/fonts/');
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(e.request, {ignoreSearch: true});
    if (asset && hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    } catch (x) { if (hit) return hit; throw x; }
  })());
});
