// Działanie offline: pliki aplikacji w pamięci telefonu. Wersja 7.4 (02346e10ba)
const CACHE = 'trening-v6-02346e10ba';
const FILES = ["./","./index.html","./app.css?v=02346e10ba","./data.js?v=02346e10ba","./xs.js?v=7c57ce8f74","./engine.js?v=7c57ce8f74","./body.bin?v=7c57ce8f74","./body_hd.bin?v=7c57ce8f74","./body_c.webp?v=7c57ce8f74","./body_n.webp?v=7c57ce8f74","./body_o.webp?v=7c57ce8f74","./avatar.bin?v=7c57ce8f74","./real.bin?v=7c57ce8f74","./env.webp?v=7c57ce8f74","./r_nm.webp?v=7c57ce8f74","./app.js?v=02346e10ba","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png","./hero.webp"];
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
