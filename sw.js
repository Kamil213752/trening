// Działanie offline: pliki aplikacji w pamięci telefonu. Wersja 7.3 (05c76a80fb)
const CACHE = 'trening-v6-05c76a80fb';
const FILES = ["./","./index.html","./app.css?v=05c76a80fb","./data.js?v=05c76a80fb","./xs.js?v=604a6c6cf6","./engine.js?v=604a6c6cf6","./body.bin?v=604a6c6cf6","./body_hd.bin?v=604a6c6cf6","./body_c.webp?v=604a6c6cf6","./body_n.webp?v=604a6c6cf6","./body_o.webp?v=604a6c6cf6","./avatar.bin?v=604a6c6cf6","./real.bin?v=604a6c6cf6","./env.webp?v=604a6c6cf6","./r_nm.webp?v=604a6c6cf6","./app.js?v=05c76a80fb","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png","./hero.webp"];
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
