// Działanie offline: pliki aplikacji w pamięci telefonu. Wersja 8.0 (a55f638d4d)
const CACHE = 'trening-v6-a55f638d4d';
const FILES = ["./","./index.html","./app.css?v=a55f638d4d","./data.js?v=a55f638d4d","./xs.js?v=2187348f99","./engine.js?v=2187348f99","./body.bin?v=2187348f99","./body_hd.bin?v=2187348f99","./body_c.webp?v=2187348f99","./body_n.webp?v=2187348f99","./body_o.webp?v=2187348f99","./avatar.bin?v=2187348f99","./real.bin?v=2187348f99","./env.webp?v=2187348f99","./r_nm.webp?v=2187348f99","./app.js?v=a55f638d4d","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png","./hero.webp"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('trening-') && k !== CACHE).slice(0, -1).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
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
