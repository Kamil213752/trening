// Działanie offline: pliki aplikacji w pamięci telefonu. Wersja 7.2 (1575957dac)
const CACHE = 'trening-v6-1575957dac';
const FILES = ["./","./index.html","./app.css?v=1575957dac","./data.js?v=1575957dac","./xs.js?v=068fde243e","./engine.js?v=068fde243e","./body.bin?v=068fde243e","./body_hd.bin?v=068fde243e","./body_c.webp?v=068fde243e","./body_n.webp?v=068fde243e","./body_o.webp?v=068fde243e","./avatar.bin?v=068fde243e","./real.bin?v=068fde243e","./env.webp?v=068fde243e","./r_nm.webp?v=068fde243e","./app.js?v=1575957dac","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png","./hero.webp"];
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
