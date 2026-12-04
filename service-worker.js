// ============================================================
// service-worker.js — PitHub PWA
// Caches the static app shell (HTML/CSS/JS) so the app opens
// instantly on repeat visits. Live API data is always fetched
// fresh over the network — never cached — so standings/results
// are never stale because of this worker.
// ============================================================

const CACHE_NAME = 'pithub-shell-v1';
const SHELL_FILES = [
  './',
  './index.html',
  './css/style.css',
  './manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Never cache API calls — live data must always be fresh.
  if (url.hostname.includes('jolpi.ca') || url.hostname.includes('open-meteo.com') || url.hostname.includes('rss2json.com')) {
    return;
  }

  // Cache-first for same-origin static assets (JS/CSS/shell/images).
  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        return cached || fetch(event.request).then((res) => {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone)).catch(() => {});
          return res;
        }).catch(() => cached);
      })
    );
  }
});
