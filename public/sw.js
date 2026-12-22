// Vite injects the production bundle names into this file at build time.
const ASSETS = /* bundle */ []
const CACHE = 'daynity-shell-' + ASSETS.join('|')
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('daynity-') && key !== CACHE)
          await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = './' + url.pathname.slice(1)
  if (!ASSETS.includes(path)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      if (request.mode === 'navigate') {
        try {
          const response = await fetch(request)
          if (response.ok) return response
        } catch {
          /* use the installed shell when offline */
        }
      }
      return (await cache.match(path)) || fetch(request)
    })(),
  )
})
