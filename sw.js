const CACHE_NAME = 'katharos-studio-v4';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './favicon.svg',
  './manifest.webmanifest',
  './recortador.html',
  './recortador.js',
  './compresor.html',
  './compresor.js',
  './conversor.html',
  './paleta.html',
  './paleta.js',
  './qr.html',
  './qr.js',
  './qrcode.min.js',
  './JsBarcode.all.min.js',
  './favicons.html',
  './favicons.js',
  './og-studio.html',
  './og-studio.js',
  './privacidad.html',
  './privacidad.js',
  './jszip.min.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
