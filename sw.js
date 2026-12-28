// Działanie offline: pliki aplikacji w pamięci telefonu. Wersja 7.0.1 (429beadd65)
const CACHE = 'trening-v6-429beadd65';
const FILES = ["./","./index.html","./app.css?v=429beadd65","./data.js?v=429beadd65","./xs.js?v=c86417ccd3","./engine.js?v=c86417ccd3","./body.bin?v=c86417ccd3","./body_hd.bin?v=c86417ccd3","./body_c.webp?v=c86417ccd3","./body_n.webp?v=c86417ccd3","./body_o.webp?v=c86417ccd3","./avatar.bin?v=c86417ccd3","./body_u.bin?v=c86417ccd3","./under_c.webp?v=c86417ccd3","./under_n.webp?v=c86417ccd3","./under_o.webp?v=c86417ccd3","./app.js?v=429beadd65","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png"];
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
