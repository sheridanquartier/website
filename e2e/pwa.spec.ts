import { expect, test } from '@playwright/test'

test('PWA: manifest.webmanifest', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest')

  expect(response.status(), 'manifest status').toBe(200)
  expect(response.headers()['content-type'] ?? '', 'manifest content type').toContain(
    'manifest+json'
  )

  const manifest = await response.json()
  expect(manifest.name).toBeTruthy()
  expect(manifest.short_name).toBeTruthy()
  expect(manifest.start_url).toBe('/')
  expect(manifest.scope).toBe('/')
  expect(manifest.display).toBe('standalone')
  expect(Array.isArray(manifest.icons)).toBe(true)
  expect(manifest.icons.length, 'manifest should expose install icons').toBeGreaterThan(0)
  for (const icon of manifest.icons) {
    expect(icon.src, 'manifest icon src').toBeTruthy()
  }
})

test('PWA: service worker', async ({ request }) => {
  const response = await request.get('/sw.js')

  expect(response.status(), 'service worker status').toBe(200)
  expect(response.headers()['content-type'] ?? '', 'service worker content type').toMatch(
    /javascript|ecmascript/i
  )

  const body = await response.text()
  expect(body).toContain('CACHE_PREFIX')
  expect(body).toContain('CACHE_VERSION')
  expect(body).toContain('PRECACHE_URLS')
  expect(body).toContain('PROTECTED_PREFIXES')
  expect(body).toContain('OFFLINE_URL')
  expect(body).toContain("self.addEventListener('install'")
  expect(body).toContain("self.addEventListener('fetch'")
})
