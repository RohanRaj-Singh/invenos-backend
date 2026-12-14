/*
 * Invenos service worker.
 *
 * Deliberately conservative: only immutable, content-hashed Vite build assets
 * are cached. Pages and Inertia data stay network-only so an offline screen can
 * never show stale stock, prices or balances. Offline transactions are a
 * separate initiative and are intentionally not queued here.
 */
const CACHE = 'invenos-static-v1'
const CACHE_PREFIX = 'invenos-static-'

self.addEventListener('install', () => {
  // No precache list: Vite asset names are content-hashed at build time.
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (!url.pathname.startsWith('/build/assets/')) return

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request)
      if (cached) return cached

      const response = await fetch(request)
      if (response.ok) cache.put(request, response.clone())
      return response
    }),
  )
})
