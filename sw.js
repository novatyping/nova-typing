/* Nova Typing service worker — offline app shell, cache-first (perf v1.8.20).
   Bump CACHE version on each release: install precaches fresh files
   (cache:'reload' bypasses HTTP cache), old caches are deleted, and
   students then load instantly from cache — no network wait, no lag.
   audio/test-audio.mp3 (~4.7MB) precache nahi hoti; pehli baar play
   hone par runtime cache mein aa jati hai. */
var CACHE = 'nova-typing-v1.8.20';
var ASSETS = [
  './', './index.html', './css/styles.css',
  './js/config.js', './js/data.js', './js/scoring.js', './js/pdf.js', './js/store.js', './js/festival.js', './js/app.js',
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' })).then(function (res) {
        if (res.ok) return c.put(u, res);
      }).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // Supabase/CDN always network
  /* Cache-first: versioned cache = hamesha current release, instant load.
     Cache miss (audio pehli baar) network se aakar cache ho jata hai. */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
