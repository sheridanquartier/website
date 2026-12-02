'use client'

import { useEffect } from 'react'

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000

/**
 * Registers the service worker and marks the standalone display mode for CSS.
 * Updates are discovered in the background but never force a page reload, so
 * an open tab cannot enter a reload loop. A new worker takes over on the next
 * navigation after it activates.
 */
export default function PWARegistration() {
  useEffect(() => {
    const supportsServiceWorker = 'serviceWorker' in navigator

    let cancelled = false
    let registration: ServiceWorkerRegistration | null = null
    let lastUpdateCheck = 0

    const checkForUpdate = (force = false) => {
      if (!supportsServiceWorker || !registration || cancelled) {
        return
      }

      const now = Date.now()
      if (!force && now - lastUpdateCheck < UPDATE_CHECK_INTERVAL_MS) {
        return
      }

      lastUpdateCheck = now
      // Offline update checks are expected to fail; the active worker stays in
      // place and no user-visible error is produced.
      registration.update().catch(() => undefined)
    }

    const trackInstallingWorker = (worker: ServiceWorker | null) => {
      if (!worker) {
        return
      }

      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          document.documentElement.dataset.swUpdate = 'ready'
        }
      })
    }

    const onControllerChange = () => {
      // Never reload from here; this only reflects the takeover in the DOM.
      document.documentElement.dataset.swUpdate = 'active'
    }

    if (supportsServiceWorker) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)
    }

    const registerServiceWorker = async () => {
      try {
        registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        })

        if (cancelled) {
          return
        }

        registration.addEventListener('updatefound', () => {
          trackInstallingWorker(registration?.installing ?? null)
        })

        if (registration.installing) {
          trackInstallingWorker(registration.installing)
        }

        if (registration.waiting) {
          document.documentElement.dataset.swUpdate = 'ready'
        }

        checkForUpdate(true)
      } catch (error) {
        // Keep the app fully usable if registration fails; log once, without
        // retrying in a loop.
        console.warn('Service worker registration failed', error)
      }
    }

    if (supportsServiceWorker) {
      if (document.readyState === 'complete') {
        void registerServiceWorker()
      } else {
        window.addEventListener('load', registerServiceWorker, { once: true })
      }
    }

    const updateDisplayMode = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
      document.documentElement.dataset.displayMode = standalone ? 'standalone' : 'browser'
    }

    updateDisplayMode()

    const mediaQuery = window.matchMedia('(display-mode: standalone)')
    mediaQuery.addEventListener('change', updateDisplayMode)

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        checkForUpdate()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelled = true
      window.removeEventListener('load', registerServiceWorker)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      mediaQuery.removeEventListener('change', updateDisplayMode)
      if (supportsServiceWorker) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
      }
    }
  }, [])

  return null
}
