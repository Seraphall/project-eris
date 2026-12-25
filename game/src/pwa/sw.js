// Keeps the whole game on the device, so it opens without internet. The build fills in VERSION and FILES (vite.config.js).
// Other games can live on the same address, and they share its caches. Only touch the ones that start with PREFIX.
const VERSION = '__VERSION__', FILES = __FILES__, PREFIX = 'eris-game-', NAME = PREFIX + VERSION;
const scope = new URL('./', self.location).href, clean = url => { const u = new URL(url); return u.origin + u.pathname; };

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(NAME);
  // The version in the address gets past copies that the browser or the host still keeps
  await Promise.all(FILES.map(async f => { const r = await fetch(`${scope}${f}?v=${VERSION}`, { cache: 'reload' }); if (!r.ok) throw new Error(`${f}: ${r.status}`); await cache.put(scope + f, r); }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== NAME) await caches.delete(k); })()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(scope)) return; const url = clean(e.request.url), key = url === scope ? scope + 'index.html' : url;
  if (FILES.includes(key.slice(scope.length))) e.respondWith((async () => await (await caches.open(NAME)).match(key) || fetch(e.request))());
});
