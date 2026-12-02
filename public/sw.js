const CACHE_PREFIX = 'sheridan-quartier-'
const CACHE_VERSION = 'v4'
const STATIC_CACHE = `${CACHE_PREFIX}static-${CACHE_VERSION}`
const OFFLINE_URL = '/'

// Only public, non-personalised shell URLs are precached.
const PRECACHE_URLS = [
  '/',
  '/quartier',
  '/projekte',
  '/neuigkeiten',
  '/manifest.webmanifest',
  '/icon/192',
  '/icon/512',
  '/apple-icon',
]

// These paths are never intercepted or cached. Access control is enforced on
// the server; the service worker must not keep authenticated responses around.
const PROTECTED_PREFIXES = ['/intern', '/admin', '/api']
const NON_CACHEABLE_NAVIGATIONS = ['/login']

const STATIC_PATHS = [
  '/manifest.webmanifest',
  '/icon/192',
  '/icon/512',
  '/apple-icon',
]

function isSameOrigin(url) {
  return url.origin === self.location.origin
}

function isProtectedPath(pathname) {
  if (NON_CACHEABLE_NAVIGATIONS.includes(pathname)) {
    return true
  }

  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

function isCacheableResponse(response) {
  return Boolean(response) && response.ok && response.status >= 200 && response.status < 300
}

function isStaticRequest(request, url) {
  if (url.pathname.startsWith('/_next/static/')) return true
  if (url.pathname.startsWith('/images/')) return true
  if (url.pathname.startsWith('/prototype-assets/')) return true
  if (STATIC_PATHS.includes(url.pathname)) return true
  return ['image', 'font', 'script', 'style'].includes(request.destination)
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE)
      // A single unavailable shell URL must not prevent the worker from
      // installing; the other public assets can still support offline use.
      await Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          // Fetch the shell without cookies so the precache only ever contains
          // the logged-out public rendering, never a personalised internal nav.
          cache.add(new Request(url, { cache: 'reload', credentials: 'omit' }))
        )
      )
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== STATIC_CACHE)
          .map((key) => caches.delete(key))
      )
      await self.clients.claim()
    })()
  )
})

async function handlePublicNavigation(request) {
  try {
    // Navigation HTML can contain login-dependent UI, so it is always fetched
    // fresh and never written to the shared cache by this handler.
    return await fetch(request)
  } catch {
    const cached = await caches.match(request)

    if (cached) {
      return cached
    }

    // The offline fallback is only reached for public navigations because
    // protected paths are skipped before a fetch handler is attached. The
    // precached shell was fetched without credentials.
    const fallback = await caches.match(OFFLINE_URL)
    return fallback || Response.error()
  }
}

async function handleStaticAsset(event) {
  const { request } = event
  const cached = await caches.match(request)

  const network = fetch(request)
    .then((response) => {
      if (isCacheableResponse(response)) {
        event.waitUntil(
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, response.clone()))
        )
      }

      return response
    })
    .catch(() => cached || Response.error())

  return cached || network
}

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET') {
    return
  }

  const url = new URL(request.url)

  if (!isSameOrigin(url) || isProtectedPath(url.pathname)) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(handlePublicNavigation(request))
    return
  }

  if (isStaticRequest(request, url)) {
    event.respondWith(handleStaticAsset(event))
  }
})
