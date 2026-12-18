const CACHE = 'inglisoar-v2-5-fix-1';
const files = [
  './',
  'index.html',
  'manifest-v25.webmanifest',
  'style-v25.css',
  'app-v24.js',
  'inglisoar-icon-192.png',
  'inglisoar-icon-512.png',
  'art/hero-reading-garden-v24.webp',
  'art/storybook-wallpaper-v25.webp',
  'audio/playground-music-v23.mp3'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.allSettled(
        files.map(async (url) => {
          const res = await fetch(url, { cache: 'no-cache' });
          if (res.ok) await cache.put(url, res);
        })
      );
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) => {
     if (cached) return cached;
        return fetch(e.request).then((res) => {
          const isRangeRequest = e.request.headers.has('range');
          if (
            res &&
            res.ok &&
            res.status !== 206 &&
            !isRangeRequest &&
            (e.request.destination === 'image' || e.request.destination === 'audio')
          ) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
  });