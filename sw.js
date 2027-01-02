/* Nova Typing service worker — resilient navigation + versioned assets (v1.8.56).
   Dawar screenshot: slow network (263 B/s) par
   "This site can't be reached ERR_FAILED .../index.html" aaya.
   Purana cache-first SW: precache adhoora ho to navigation fetch fail
   aur fallback caches.match('./index.html') undefined return kar deta
   tha — respondWith(undefined) = ERR_FAILED.

   Naya rule:
   - HTML navigation: NETWORK-FIRST (fresh index), 3.5s timeout par
     cache fallback, dono fail hon to synthetic offline page —
     navigation kabhi ERR_FAILED nahi degi.
   - Static assets (css/js/icons/manifest): cache-first, phir network.
   - Audio / range requests: SW beech mein nahi aata (network only),
     partial 206 responses cache nahi hoti.
   - Install precache best-effort (ek file fail = baaki phir bhi cache),
     skipWaiting + clients.claim se safe turant update, purane cache delete.
   audio/test-audio.mp3 (~6MB, v1.8.56 Dawar trimmed) precache nahi hoti. */
var CACHE = 'nova-typing-v1.8.56';
var V = '?v=1.8.56'; /* asset version: naya deploy = naye URL, purana cache kabhi nahi chalega */
var ASSETS = [
  './', './index.html', './css/styles.css' + V,
  './js/config.js' + V, './js/data.js' + V, './js/scoring.js' + V, './js/pdf.js' + V, './js/store.js' + V, './js/festival.js' + V, './js/steno.js' + V, './js/app.js' + V,
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'
];
var NAV_TIMEOUT_MS = 3500;

function offlinePage() {
  var html = '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Nova Typing — slow network</title></head>' +
    '<body style="font-family:system-ui,sans-serif;text-align:center;padding:48px 20px;background:#062a38;color:#effdf7">' +
    '<div style="font-size:52px">⌨️</div><h1>Nova Typing</h1>' +
    '<p>Network bahut slow hai. Thodi der ruk kar dobara try karo — ' +
    'aapka data safe hai.</p>' +
    '<p><button onclick="location.reload()" style="font-size:17px;padding:12px 26px;border-radius:12px;border:0;background:#2563eb;color:#fff">↻ Dobara Try Karo</button></p>' +
    '</body></html>';
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

function cachePut(request, response) {
  if (!response || !response.ok || response.status !== 200) return Promise.resolve();
  var copy = response.clone();
  return caches.open(CACHE).then(function (c) { return c.put(request, copy); }).catch(function () {});
}

function isNavigation(request, url) {
  if (request.mode === 'navigate') return true;
  var accept = request.headers.get('accept') || '';
  if (accept.indexOf('text/html') >= 0) return true;
  return url.pathname === '/' || /\.html?$/i.test(url.pathname);
}

function handleNavigation(request) {
  return caches.match('./index.html', { ignoreSearch: true }).then(function (cached) {
    var network = fetch(request, { cache: 'no-cache' }).then(function (res) { /* v1.8.53: HTTP cache se purana index kabhi nahi — server se revalidate */
      if (res && res.ok) cachePut('./index.html', res.clone());
      return res;
    });
    if (!cached) {
      /* Cache nahi hai: network ka wait karo, fail ho to offline page —
         kabhi undefined / ERR_FAILED nahi. */
      return network.catch(function () { return offlinePage(); });
    }
    /* Cache hai: network ko 3.5s do (fresh index), slow ho to cache se
       turant kholo; network baad mein aaye to cache update ho jayega. */
    var timeout = new Promise(function (resolve) {
      setTimeout(function () { resolve(cached); }, NAV_TIMEOUT_MS);
    });
    return Promise.race([network.catch(function () { return cached; }), timeout])
      .catch(function () { return cached; });
  }).catch(function () { return offlinePage(); });
}

function handleStatic(request) {
  /* EXACT match pehle (?v= samet): naya version purane cache se kabhi
     nahi milega — Dawar screenshot ki asli wajah yahi thi
     (ignoreSearch:true purani CSS/JS de raha tha). Network fail ho
     tabhi purana cached version fallback (offline safety). */
  return caches.match(request).then(function (hit) {
    if (hit) return hit;
    return fetch(request).then(function (res) {
      cachePut(request, res.clone());
      return res;
    }).catch(function () {
      return caches.match(request, { ignoreSearch: true }).then(function (old) {
        return old || new Response('', { status: 504, statusText: 'Offline' });
      });
    });
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' })).then(function (res) {
        if (res.ok && res.status === 200) return c.put(u, res);
      }).catch(function () { /* ek file fail = baaki precache phir bhi */ });
    }));
  }).then(function () { return self.skipWaiting(); }).catch(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }).catch(function () {}));
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // Supabase/CDN always network
  if (e.request.headers.get('range')) return; // audio streaming: network only
  if (/\.mp3$/i.test(url.pathname)) return;    // test audio: network only
  e.respondWith(isNavigation(e.request, url)
    ? handleNavigation(e.request)
    : handleStatic(e.request));
});
