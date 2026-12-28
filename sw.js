// Działanie offline: pliki aplikacji w pamięci telefonu. Wersja 6.5 (d484c82ecc)
const CACHE = 'trening-v6-d484c82ecc';
const FILES = ["./","./index.html","./app.css?v=d484c82ecc","./data.js?v=d484c82ecc","./xs.js?v=112de354e1","./engine.js?v=112de354e1","./body.bin?v=112de354e1","./body_hd.bin?v=112de354e1","./body_c.webp?v=112de354e1","./body_n.webp?v=112de354e1","./body_o.webp?v=112de354e1","./app.js?v=d484c82ecc","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png"];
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
