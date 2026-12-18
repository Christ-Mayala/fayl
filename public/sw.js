/* Service worker Fayl : coquille de l'application mise en cache, outils locaux. */
const CACHE = 'fayl-coquille-v4';
const COQUILLE = [
  '/',
  '/index.html',
  '/hors-ligne.html',
  '/manifest.webmanifest',
  '/icone.svg',
  '/icone-180.png',
  '/icone-192.png',
  '/icone-512.png',
  '/icone-maskable-192.png',
  '/icone-maskable-512.png',
  '/favicon.ico',
  '/favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(COQUILLE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Ne jamais mettre en cache les appels API ni les librairies CDN volumineuses
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Navigation : reseau d'abord, repli sur la coquille en cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copie = res.clone();
          caches.open(CACHE).then((c) => c.put('/index.html', copie)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('/hors-ligne.html').then((r) => r || caches.match('/index.html').then((r2) => r2 || Response.error())))
    );
    return;
  }

  // Ressources : cache d'abord, puis reseau (et mise en cache)
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copie = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copie)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached || Response.error());
    })
  );
});
