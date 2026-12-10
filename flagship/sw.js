/* Trimy Tomees app: offline support.
   Pages: network first, fall back to the saved copy (always fresh when online).
   Files (css, js, images, fonts): saved copy first, refreshed in the background.
   Bump VERSION on every release so old files are cleared. */
const VERSION = 'tt-v5';
const SHELL = [
  './book.html', './book.css?v=8', './booking/book.js?v=2', './booking/catalog.js?v=1', './booking/slots.js?v=1',
  './logo/trimy-tomees-monogram.svg', './app/icon-192.png', './manifest.webmanifest',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return; // WhatsApp, Maps and the like go straight to the network

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./book.html'))));
    return;
  }

  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req);
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
