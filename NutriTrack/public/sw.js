/*
 * Service Worker de NutriTrack (PWA).
 * - Permite instalar la aplicación web como app nativa (standalone).
 * - Cachea el shell y los recursos estáticos de producción para abrir rápido e incluso sin red.
 * - Evita cachear llamadas a la API o endpoints internos de Metro en desarrollo.
 */

const CACHE_NAME = 'nutritrack-pwa-v2';
const PRECACHE_URLS = [
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

const DEV_IGNORE_PREFIXES = [
  '/_expo/error-overlay-meta',
  '/hot',
  '/symbolicate',
  '/inspector',
  '/message',
  '/status',
  '/logs',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(PRECACHE_URLS);
        // Intenta precachear la raíz sin fallar la instalación si aún no responde en dev.
        try {
          await cache.add('/');
        } catch {
          // Se cacheará en la primera navegación.
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('nutritrack-pwa-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function esRecursoIgnorado(url) {
  if (url.origin !== self.location.origin) return true;
  if (url.pathname.startsWith('/api/')) return true;
  if (url.searchParams.get('dev') === 'true' || url.pathname.endsWith('.bundle')) return true;
  return DEV_IGNORE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (esRecursoIgnorado(url)) return;

  // 1) Navegaciones HTML: Network-First con respaldo en caché (siempre actualizado cuando hay red).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          }
          return response;
        })
        .catch(() => caches.match('/').then((cached) => cached || caches.match(request)))
    );
    return;
  }

  // 2) Bundles y assets estáticos con hash generados por Expo: Cache-First.
  if (url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // 3) Íconos y manifiesto: Stale-While-Revalidate.
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.json') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
