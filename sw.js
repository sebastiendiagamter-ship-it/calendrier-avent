// Notifications du Défi de l'Avent (OneSignal) + pastille sur l'icône
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
self.addEventListener('push', e => {
  try {
    const d = e.data ? e.data.json() : null;
    const a = d && d.custom && d.custom.a;
    if (a && a.badge !== undefined && self.navigator && self.navigator.setAppBadge) {
      const n = Number(a.badge) || 0;
      e.waitUntil(n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge());
    }
  } catch (err) {}
});
