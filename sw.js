// Działanie offline: pliki aplikacji w pamięci telefonu. Wersja 10.0 (f4020a9911)
const CACHE = 'trening-v6-f4020a9911';
const FILES = ["./","./index.html","./app.css?v=f4020a9911","./data.js?v=f4020a9911","./xs.js?v=2187348f99","./engine.js?v=2187348f99","./body.bin?v=2187348f99","./body_hd.bin?v=2187348f99","./body_c.webp?v=2187348f99","./body_n.webp?v=2187348f99","./body_o.webp?v=2187348f99","./avatar.bin?v=2187348f99","./real.bin?v=2187348f99","./env.webp?v=2187348f99","./r_nm.webp?v=2187348f99","./app.js?v=f4020a9911","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png","./hero.webp"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('trening-') && k !== CACHE).slice(0, -1).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('push', (e) => { let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { } e.waitUntil(self.registration.showNotification(String(d.t || 'Trening').slice(0, 80), { body: String(d.b || '').slice(0, 160), icon: 'icon-192.png', badge: 'icon-192.png', tag: String(d.k || 'trening'), lang: 'pl' })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => (L.length ? L[0].focus() : self.clients.openWindow('./')))); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // najpierw pamięć telefonu — aplikacja startuje od razu, także przy słabym zasięgu
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then((c) => c.match('./index.html')).then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((r) => r || caches.match(req)).then((r) => r || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))));
});
