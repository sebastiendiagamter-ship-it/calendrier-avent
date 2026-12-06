// Service worker minimal du Défi de l'Avent : pastille sur l'icône (pas de cache, pour toujours avoir la dernière version)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) {}
  const n = Number(d.badge || 0);
  e.waitUntil(Promise.all([
    self.navigator && self.navigator.setAppBadge ? (n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge()) : Promise.resolve(),
    d.titre ? self.registration.showNotification(d.titre, { body: d.texte || '', icon: d.icone || undefined }) : Promise.resolve()
  ]));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.openWindow('./')); });
