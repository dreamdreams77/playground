/* Keeps a copy of the game for when there is no internet. With internet, the newest version always comes first. */
const NAME = 'petey-1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((n) => n.startsWith('petey-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url), here = new URL('./', self.registration.scope); if (q.method !== 'GET' || u.origin !== here.origin || !u.pathname.startsWith(here.pathname)) return;
  const home = u.pathname === here.pathname || u.pathname === here.pathname + 'index.html', name = u.pathname.slice(here.pathname.length); if (!home && !FILES.includes(name)) return; /* everything is in one file, so this is all there is */
  const key = home ? here.href : u.href;
  e.respondWith((async () => {
    const box = await caches.open(NAME), kept = await box.match(key), fresh = fetch(q, home ? { cache: 'no-cache' } : {}).then(async (r) => { if (r.ok && r.type === 'basic') await box.put(key, r.clone()); return r; });
    if (!kept) return fresh; const late = new Promise((r) => setTimeout(r, 6000, null)); /* a very slow network should not keep anybody out of the festival */
    e.waitUntil(fresh.catch(() => {})); const r = await Promise.race([fresh.catch(() => null), late]); return r && r.ok ? r : kept;
  })());
});
