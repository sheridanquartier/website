import { afterEach, describe, expect, it } from 'vitest'
import { isSameOriginRequest, rejectCrossOriginRequest } from '@/lib/security/csrf'

const originalNodeEnv = process.env.NODE_ENV

function createRequest(url: string, headers: Record<string, string> = {}) {
  return new Request(url, { method: 'POST', headers })
}

function setNodeEnv(value: string | undefined) {
  const env = process.env as Record<string, string | undefined>

  if (value === undefined) {
    delete env.NODE_ENV
  } else {
    env.NODE_ENV = value
  }
}

function restoreNodeEnv() {
  setNodeEnv(originalNodeEnv)
}

describe('same-origin CSRF guard', () => {
  afterEach(() => {
    restoreNodeEnv()
  })

  it('accepts a normal same-origin request with a matching Origin header', () => {
    const request = createRequest('https://quartier.test/api/intern/posts', {
      origin: 'https://quartier.test',
    })

    expect(isSameOriginRequest(request)).toBe(true)
    expect(rejectCrossOriginRequest(request)).toBeNull()
  })

  it('accepts a request without Origin when the browser marks it same-origin', () => {
    const request = createRequest('https://quartier.test/api/intern/posts', {
      'sec-fetch-site': 'same-origin',
    })

    expect(isSameOriginRequest(request)).toBe(true)
  })

  it('accepts a same-origin navigation request marked as none', () => {
    const request = createRequest('https://quartier.test/api/intern/posts', {
      'sec-fetch-site': 'none',
    })

    expect(isSameOriginRequest(request)).toBe(true)
  })

  it('rejects a cross-origin Origin header', () => {
    const request = createRequest('https://quartier.test/api/intern/posts', {
      origin: 'https://evil.example.test',
    })

    expect(isSameOriginRequest(request)).toBe(false)
  })

  it('rejects a same-site but cross-origin request', () => {
    const request = createRequest('https://quartier.test/api/intern/posts', {
      'sec-fetch-site': 'same-site',
    })

    expect(isSameOriginRequest(request)).toBe(false)
  })

  it('rejects cross-site requests without an Origin header', () => {
    const request = createRequest('https://quartier.test/api/intern/posts', {
      'sec-fetch-site': 'cross-site',
    })

    expect(isSameOriginRequest(request)).toBe(false)
  })

  it('uses the forwarded host when behind a proxy', () => {
    const request = createRequest('http://internal:3000/api/intern/posts', {
      origin: 'https://quartier.test',
      'x-forwarded-host': 'quartier.test',
      'x-forwarded-proto': 'https',
    })

    expect(isSameOriginRequest(request)).toBe(true)
  })

  it('rejects an Origin that does not match the forwarded host', () => {
    const request = createRequest('http://internal:3000/api/intern/posts', {
      origin: 'https://quartier.test',
      'x-forwarded-host': 'evil.example.test',
      'x-forwarded-proto': 'https',
    })

    expect(isSameOriginRequest(request)).toBe(false)
  })

  it('rejects a protocol downgrade in production', () => {
    setNodeEnv('production')

    const request = createRequest('https://quartier.test/api/intern/posts', {
      origin: 'http://quartier.test',
    })

    expect(isSameOriginRequest(request)).toBe(false)
  })

  it('fails closed in production when no origin information is present', () => {
    setNodeEnv('production')

    const request = createRequest('https://quartier.test/api/intern/posts')

    expect(isSameOriginRequest(request)).toBe(false)
  })

  it('allows non-browser server-to-server requests outside production', () => {
    const request = createRequest('https://quartier.test/api/intern/posts')

    expect(isSameOriginRequest(request)).toBe(true)
  })

  it('returns a 403 JSON response for rejected requests', async () => {
    const response = rejectCrossOriginRequest(
      createRequest('https://quartier.test/api/intern/posts', {
        origin: 'https://evil.example.test',
      })
    )

    expect(response).not.toBeNull()
    expect(response?.status).toBe(403)
    await expect(response?.json()).resolves.toEqual({
      error: 'Ungültige Anfrageherkunft',
    })
  })
})
