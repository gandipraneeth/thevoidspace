/* The Void Space — service worker.
   Network-first for page navigations (so updates arrive promptly, with
   the cached shell as the offline fallback); cache-first for static
   assets. External Suggestion Box calls (POST) are never touched here.
   CACHE_VERSION is a content hash of the app shell, stamped by
   scripts/stamp-sw.mjs — run it after changing any app file so updates
   always reach installed copies. */
'use strict';

var CACHE_VERSION = 'voidspace-parity-test-20261230b'; /* local parity build: restamp before any publish */

var APP_SHELL = [
  './index.html',
  './privacy.html',
  './suggestions.css',
  './suggestions.js',
  './styles.css',
  './lines.css',
  './lines.js',
  './core.js',
  './app.js',
  './manifest.webmanifest',
  './.../assets/icons/icon-192.png',
  './.../assets/icons/icon-512.png',
  './.../assets/icons/icon-maskable-512.png',
  './.../assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return (key === CACHE_VERSION || key.indexOf('voidspace-parity-test-') !== 0) ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function cacheCopy(request, response) {
  if (response && response.ok) {
    var copy = response.clone();
    caches.open(CACHE_VERSION).then(function (cache) {
      cache.put(request, copy);
    });
  }
  return response;
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // never touch external requests

  if (request.mode === 'navigate') {
    // Network-first: fresh HTML when online, cached page when offline.
    event.respondWith(
      fetch(request)
        .then(function (response) { return cacheCopy(request, response); })
        .catch(function () {
          return caches.match(request, { ignoreSearch: true })
            .then(function (cached) { return cached || caches.match('./index.html'); });
        })
    );
    return;
  }

  // Cache-first for static assets, filling the cache on a miss.
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(request)
        .then(function (response) { return cacheCopy(request, response); })
        .catch(function () {
          return new Response('', { status: 504, statusText: 'Offline' });
        });
    })
  );
});
