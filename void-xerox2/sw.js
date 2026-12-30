/* Self-destroying service worker (test build, 2026-12-30).
   Previous builds registered a cache-first shell; a phone holding
   that registration served stale files after fixes shipped.
   This worker deletes every Void cache and unregisters itself.
   app.js no longer registers any service worker. */
'use strict';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.registration.unregister(); })
      .then(function () { return self.clients.matchAll(); })
      .then(function (clients) {
        clients.forEach(function (c) { c.navigate(c.url); });
      })
  );
});
