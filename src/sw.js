/* global VERSION, PRECACHE */
// Offline support, registered only when the user turns it on (#/traces).
// VERSION and PRECACHE are injected at build time (see vite.config.js).
// Same-origin GET only. The API is never cached, so nothing she types is ever stored here.
const CACHE = `jl-${VERSION}`
// Set when the user turns offline mode off, so this worker stops serving until it is gone.
let disabled = false

self.addEventListener('install', (event) => {
  // No skipWaiting here: a new version waits until the user accepts the update.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('jl-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'disable') disabled = true
  if (event.data?.type === 'skipWaiting') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (disabled || request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // The app shell: try the network so content stays current, fall back to the cached copy.
  if (request.mode === 'navigate') {
    const key = url.pathname === '/neutre.html' ? '/neutre.html' : '/'
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(key, copy))
          }
          return res
        })
        .catch(() => caches.match(key).then((hit) => hit || Response.error())),
    )
    return
  }

  // Hashed assets, images and the exit page never change for a given version.
  event.respondWith(caches.match(request).then((hit) => hit || fetch(request)))
})
