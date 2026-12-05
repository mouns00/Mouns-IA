const C = 'mouns-v2';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mouns-') && n !== C).map(n => caches.delete(n)))));
  self.clients.claim();
});

const keep = (req, res) => { if (res.ok || res.type === 'opaque') caches.open(C).then(c => c.put(req, res)); };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    // L'appli : d'abord le réseau (mises à jour), sinon la copie hors ligne.
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { keep(req, r.clone()); return r; }).catch(() => caches.match(req, { ignoreSearch: true })));
  } else if (/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    // Bibliothèques et police : copie locale d'abord.
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { keep(req, r.clone()); return r; })));
  }
});
