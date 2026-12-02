import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/auth/login/route'
import { MIN_COOKIE_SECRET_LENGTH } from '@/lib/security/env'

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  resetRateLimit: vi.fn(),
  getClientIp: vi.fn(() => '203.0.113.11'),
}))

vi.mock('@/lib/security/rateLimit', () => ({
  consumeRateLimit: mocks.consumeRateLimit,
  getClientIp: mocks.getClientIp,
  resetRateLimit: mocks.resetRateLimit,
}))

const originalCookieSecret = process.env.COOKIE_SECRET
const originalInternalPassword = process.env.INTERNAL_PASSWORD
const originalNodeEnv = process.env.NODE_ENV

function restoreEnv(name: 'COOKIE_SECRET' | 'INTERNAL_PASSWORD', value: string | undefined) {
  if (value === undefined) {
    delete process.env[name]
  } else {
    process.env[name] = value
  }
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

function createRequest(
  password: string,
  ip: string,
  headers: Record<string, string> = {},
) {
  return new NextRequest('https://quartier.test/api/auth/login', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
      ...headers,
    },
    body: JSON.stringify({ password }),
  })
}

function allowRateLimit() {
  mocks.consumeRateLimit.mockResolvedValue({
    allowed: true,
    remaining: 9,
    retryAfterSeconds: 900,
  })
}

describe('internal auth login route', () => {
  beforeEach(() => {
    mocks.consumeRateLimit.mockReset()
    mocks.resetRateLimit.mockReset()
    mocks.getClientIp.mockClear()
    allowRateLimit()
    mocks.resetRateLimit.mockResolvedValue(undefined)
  })

  afterEach(() => {
    restoreEnv('COOKIE_SECRET', originalCookieSecret)
    restoreEnv('INTERNAL_PASSWORD', originalInternalPassword)
    restoreNodeEnv()
  })

  it('rejects a wrong password', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
    const response = await POST(createRequest('wrong-password', '203.0.113.11'))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Falsches Passwort' })
  })

  it('sets signed cookies on a successful login', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
    process.env.COOKIE_SECRET = 'c'.repeat(MIN_COOKIE_SECRET_LENGTH)

    const response = await POST(createRequest('Gemeinschaft', '203.0.113.12'))

    expect(response.status).toBe(200)
    expect(response.cookies.get('quartier_session')?.value).toBeTruthy()
    expect(response.cookies.get('quartier_owner')?.value).toBeTruthy()
    expect(mocks.resetRateLimit).toHaveBeenCalledTimes(1)
  })

  it('rejects a hostile origin before parsing credentials or consuming a limit', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'

    const response = await POST(
      createRequest('Gemeinschaft', '203.0.113.13', {
        origin: 'https://evil.example.test',
      }),
    )

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anfrageherkunft' })
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled()
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })

  it('rejects a production request without origin information', async () => {
    setNodeEnv('production')
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'

    const response = await POST(createRequest('Gemeinschaft', '203.0.113.14'))

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anfrageherkunft' })
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled()
  })

  it('accepts a same-origin browser request', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
    process.env.COOKIE_SECRET = 'c'.repeat(MIN_COOKIE_SECRET_LENGTH)

    const response = await POST(
      createRequest('Gemeinschaft', '203.0.113.15', {
        origin: 'https://quartier.test',
      }),
    )

    expect(response.status).toBe(200)
  })

  it('returns 429 when the durable limiter rejects the attempt', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
    mocks.consumeRateLimit.mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 120,
    })

    const response = await POST(createRequest('Gemeinschaft', '203.0.113.16'))

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('120')
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })

  it('fails closed with a generic 500 when the durable limiter is unavailable', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
    mocks.consumeRateLimit.mockRejectedValueOnce(new Error('database unavailable'))

    const response = await POST(createRequest('Gemeinschaft', '203.0.113.17'))

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })

  it('fails closed when INTERNAL_PASSWORD is missing', async () => {
    delete process.env.INTERNAL_PASSWORD

    const response = await POST(createRequest('Gemeinschaft', '203.0.113.18'))

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })

  it('fails closed when COOKIE_SECRET is missing', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
    delete process.env.COOKIE_SECRET

    const response = await POST(createRequest('Gemeinschaft', '203.0.113.19'))

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })

  it('fails closed when COOKIE_SECRET is too short', async () => {
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
    process.env.COOKIE_SECRET = 'c'.repeat(MIN_COOKIE_SECRET_LENGTH - 1)

    const response = await POST(createRequest('Gemeinschaft', '203.0.113.20'))

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })
})
