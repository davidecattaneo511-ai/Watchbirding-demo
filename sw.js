
const CACHE_NAME = 'watchbirding-offline-v30';
const PRIVATE_CARDS_CACHE = 'wb-private-cards-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './birdex.csv',
  './cards.json',
  './audio_birdex/index.json',
  './audio_xc/index.json',
  './css/base.css',
  './css/nav.css',
  './css/birddex.css',
  './css/birdex.css',
  './css/scanner.css',
  './css/radio.css',
  './css/radar.css',
  './css/migrazioni.css',
  './css/allerte.css',
  './css/uscita.css',
  './css/map.css',
  './css/squadra.css',
  './css/medaglie.css',
  './css/phylo.css',
  './css/schede.css',
  './js/core.js',
  './js/guida.js',
  './js/birddex.js',
  './js/birdex.js',
  './js/targets.js',
  './js/scanner.js',
  './js/nav.js',
  './js/radio.js',
  './js/radar.js',
  './js/migrazioni.js',
  './js/allerte.js',
  './js/uscita.js',
  './js/map.js',
  './js/squadra.js',
  './js/medaglie.js',
  './js/phylo.js',
  './js/schede.js',
  './js/qrsync.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== PRIVATE_CARDS_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Network-first per HTML/CSS/JS/JSON così gli aggiornamenti compaiono subito; cache-first per audio, .glb e sticker
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isStickerCdn =
    url.hostname.includes('jsdelivr.net') ||
    url.hostname.includes('everybird') ||
    url.hostname.includes('birdalbum') ||
    url.hostname.includes('tfhub.dev') ||
    url.hostname.includes('gstatic.com') ||
    url.hostname.includes('kaggle.com');
  if (!isSameOrigin && !isStickerCdn) return;

  const isCodeOrDoc = isSameOrigin && (
    event.request.mode === 'navigate' ||
    /\.(html|js|css|json|wbcard)$/i.test(url.pathname) ||
    url.pathname.endsWith('/')
  );

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200) return response;
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});
