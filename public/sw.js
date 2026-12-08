/*
 * IronLog service worker — hand-rolled for Next.js static export on GitHub
 * Pages (next-pwa-style build plugins fight `output: 'export'`, and this is
 * ~90 lines that do exactly what a gym log needs).
 *
 * Strategy:
 *  - install:  precache the four route shells + manifest + icons. Baked
 *              asset hashes are picked up at runtime instead.
 *  - activate: delete stale caches from older versions.
 *  - fetch:    navigations are network-first (fresh HTML when online) with a
 *              cached fallback; everything else under the app scope is
 *              cache-first (immutable /_next/static chunks, icons, manifest).
 *
 * The base path (e.g. "/ironlog") is derived from the SW's own scope, so the
 * same file works for any repo name and for user/organization root sites.
 */

const VERSION = 'v1';
const CACHE = `ironlog-${VERSION}`;
const BASE = new URL(self.registration.scope).pathname.replace(/\/+$/, '');

const PRECACHE_URLS = [
  `${BASE}/`,
  `${BASE}/workout/`,
  `${BASE}/progress/`,
  `${BASE}/history/`,
  `${BASE}/manifest.json`,
  `${BASE}/icons/icon-192.png`,
  `${BASE}/icons/icon-512.png`,
  `${BASE}/favicon.svg`,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // One missing asset (e.g. an icon) must not block offline support for
      // everything else, so settle individually instead of addAll().
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          const response = await fetch(url, { cache: 'reload' });
          if (response.ok) await cache.put(url, response);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(`${BASE}/`)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    const cache = await caches.open(CACHE);
    cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached =
      (await caches.match(request, { ignoreSearch: true })) ||
      (await caches.match(`${BASE}/`));
    return (
      cached ||
      new Response('IronLog is offline and this page was never cached.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain' },
      })
    );
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}
