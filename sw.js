/* Nova Typing service worker — offline app shell.
   Bump CACHE version on each release so students get updates automatically. */
var CACHE = 'nova-typing-v1.8.10';
/* audio/test-audio.mp3 (owner ki 10-min file, ~4.9MB) precache nahi hoti;
   pehli baar play hone par runtime cache mein aa jati hai. */
var ASSETS = [
  './', './index.html', './css/styles.css',
  './js/config.js', './js/data.js', './js/scoring.js', './js/pdf.js', './js/store.js', './js/app.js',
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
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
  e.respondWith(
    fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () {
      return caches.match(e.request).then(function (hit) { return hit || caches.match('./index.html'); });
    })
  );
});
