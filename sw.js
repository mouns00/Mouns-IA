// Service worker de MOUNS : garde l'appli disponible hors ligne.
// La bêta (/beta/) a son propre cache, pour ne jamais effacer celui de la production.
const P = self.registration.scope.includes('/beta/') ? 'mouns-beta-' : 'mouns-v';
const C = P + '128';
const SHELL = ['./', 'index.html', 'css/app.css', 'css/neon.css', 'js/tour.js', 'js/devi.js','js/app.js', 'js/compte.js', 'js/vendor/nostr.bundle.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(P) && n !== C).map(n => caches.delete(n)))));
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
    // Cache à part, jamais vidé par les mises à jour : le cerveau hors ligne marche aussi en mode avion.
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open('mouns-lib').then(x => x.put(req, c)); } return r; })));
  }
});

// Serveur MOUNS Push : message ou appel reçu, même appli fermée.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  // Rappel (rendez-vous, papier, démarche) : le texte est gardé dans le téléphone, le serveur n'envoie qu'un numéro
  if (d.type === 'rappel') return e.waitUntil(caches.open('mouns-rappels').then(c => c.match(new URL('rappels.json', self.registration.scope))).then(r => r ? r.json() : {}).catch(() => ({})).then(m => { const x = m[d.id] || {}; if (x.done || (!x.title && /^al/.test(d.id))) return; return self.registration.showNotification(x.title || '⏰ Rappel MOUNS', { body: x.body || 'Ouvre MOUNS pour voir ton rappel.', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'mouns-rap-' + d.id, renotify: true, requireInteraction: !!x.al, vibrate: x.al ? [800, 300, 800, 300, 800, 300, 800] : [200, 100, 200], data: { open: x.u || '' }, actions: x.al ? [{ action: 'stop', title: '⏹ Arrêter' }] : [] }); }));
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    // iPhone : chaque notification reçue DOIT s'afficher, sinon iOS coupe les notifications de MOUNS
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (!ios && d.type !== 'declined' && l.some(c => c.visibilityState === 'visible')) return; // l'appli ouverte s'en charge
    if (ios && d.type !== 'call' && d.type !== 'missed' && l.some(c => c.visibilityState === 'visible')) return self.registration.showNotification(d.from || 'MOUNS', { body: 'Nouveau message', tag: 'mouns-msg-' + (d.room || ''), silent: true }).then(() => self.registration.getNotifications({ tag: 'mouns-msg-' + (d.room || '') })).then(n => n.forEach(x => x.close()));
    // L'autre a refusé depuis son écran d'appel
    if (d.type === 'declined') { l.forEach(c => c.postMessage({ refusedRoom: d.room })); if (l.some(c => c.visibilityState === 'visible')) return; return self.registration.showNotification('Appel refusé', { tag: 'mouns-refus', silent: true, icon: 'icon-192.png', data: { room: d.room } }); }
    const call = d.type === 'call';
    // Appel terminé, ou notification d'appel arrivée trop tard : on remplace la sonnerie par une notification muette
    const late = call && d.t && Date.now() - d.t > 40000;
    if (d.type === 'end' || late) return self.registration.getNotifications({ tag: 'mouns-call' }).then(n => { n.forEach(x => x.close()); if (!ios) return; return self.registration.showNotification(late ? '📵 Appel manqué' : 'Appel terminé', { body: d.from ? 'de ' + d.from : '', tag: 'mouns-call', silent: true, data: { room: d.room } }); });
    if (d.type === 'missed') return self.registration.getNotifications({ tag: 'mouns-call' }).then(n => { n.forEach(x => x.close()); return self.registration.showNotification('📵 Appel manqué', { body: (d.video ? 'Appel vidéo' : 'Appel vocal') + (d.from ? ' de ' + d.from : ''), icon: 'icon-192.png', badge: 'icon-192.png', tag: 'mouns-missed-' + (d.room || ''), renotify: true, data: { room: d.room } }); });
    return self.registration.showNotification(call ? (d.video ? '📹 Appel vidéo' : '📞 Appel') + (d.from ? ' de ' + d.from : '') : (d.from || 'MOUNS'), {
      body: call ? 'Touche pour répondre' : 'Nouveau message', icon: 'icon-192.png', badge: 'icon-192.png',
      tag: call ? 'mouns-call' : 'mouns-msg-' + (d.room || ''), renotify: true, requireInteraction: call,
      vibrate: call ? [800, 400, 800, 400, 800, 400, 800, 400, 800] : [200], data: { room: d.room, call },
      actions: call ? [{ action: 'accept', title: '✅ Répondre' }, { action: 'decline', title: '❌ Refuser' }] : []
    });
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const open = e.notification.data && e.notification.data.open;
  if (e.action === 'stop') return;
  if (open) return e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { if (l.length) { l[0].postMessage({ openMod: open }); return l[0].focus(); } return clients.openWindow(self.registration.scope + '?open=' + open); }));
  const room = e.notification.data && e.notification.data.room, acc = e.notification.data && e.notification.data.call ? '&accept=1' : '';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    if (e.action === 'decline') {
      // Refus depuis la notification : prévenir celui qui appelle
      if (!room) return;
      if (l.length) return l[0].postMessage({ declineRoom: room });
      return clients.openWindow(self.registration.scope + '?room=' + encodeURIComponent(room) + '&decline=1');
    }
    if (l.length) { if (room) l[0].postMessage({ openRoom: room, accept: !!acc }); return l[0].focus(); }
    return clients.openWindow(self.registration.scope + (room ? '?room=' + encodeURIComponent(room) + acc : ''));
  }));
});
