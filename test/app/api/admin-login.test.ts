import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/admin/login/route'

const mocks = vi.hoisted(() => ({
  getUserProfile: vi.fn(),
  consumeRateLimit: vi.fn(),
  resetRateLimit: vi.fn(),
  getClientIp: vi.fn(
    (headers: Headers) =>
      headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '203.0.113.30',
  ),
}))

vi.mock('@/lib/db/repositories/users', () => ({
  getUserProfile: mocks.getUserProfile,
}))

vi.mock('@/lib/security/rateLimit', () => ({
  consumeRateLimit: mocks.consumeRateLimit,
  getClientIp: mocks.getClientIp,
  resetRateLimit: mocks.resetRateLimit,
}))

// Use the real framework-agnostic proxy, which contains the origin fallback,
// Set-Cookie sanitizing and session-data minting under test. Only the
// Next-specific adapter is replaced because it imports next/headers, which is
// unavailable in this Node test environment; the admin route is what supplies
// the same-origin request URL that makes the fallback work.
vi.mock('@/lib/auth/neon', async () => {
  const { handleAuthProxyRequest } = await import('@neon/auth/server')

  return {
    getNeonAuthHandler: () => ({
      POST: async (
        request: Request,
        context: { params: Promise<{ path: string[] }> },
      ) => {
        const { path } = await context.params
        return handleAuthProxyRequest({
          request,
          path: path.join('/'),
          baseUrl: 'https://auth.example.test',
          cookieSecret: 'test-neon-auth-cookie-secret-at-least-32-characters',
          sameSite: 'lax',
        })
      },
    }),
  }
})

const SESSION_COOKIE = '__Secure-neon-auth.session_token'
const SESSION_DATA_COOKIE = '__Secure-neon-auth.local.session_data'
const SIGN_IN_SESSION_COOKIE = `${SESSION_COOKIE}=signed-session-token; Path=/; HttpOnly; SameSite=Lax; Secure`
const SIGN_OUT_SESSION_COOKIE = `${SESSION_COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax; Secure`

const fetchMock = vi.fn()

function jsonResponse(
  body: unknown,
  options: { status?: number; setCookies?: string[] } = {},
) {
  const headers = new Headers({ 'content-type': 'application/json' })
  for (const setCookie of options.setCookies ?? []) {
    headers.append('set-cookie', setCookie)
  }

  return new Response(JSON.stringify(body), {
    status: options.status ?? 200,
    headers,
  })
}

function sessionPayload() {
  const now = new Date().toISOString()

  return {
    session: {
      id: 'session-id',
      token: 'signed-session-token',
      userId: 'neon-user-id',
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      createdAt: now,
      updatedAt: now,
    },
    user: {
      id: 'neon-user-id',
      email: 'admin@quartier-admin.local',
      emailVerified: true,
      name: 'Admin',
      createdAt: now,
      updatedAt: now,
    },
  }
}

function installDefaultFetch() {
  fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
    const url = new URL(
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url,
    )

    if (url.pathname === '/sign-in/email') {
      const response = jsonResponse(
        {
          redirect: false,
          token: 'secret-session-token',
          url: null,
          user: { id: 'neon-user-id' },
        },
        { setCookies: [SIGN_IN_SESSION_COOKIE] },
      )
      response.headers.set('set-auth-token', 'secret-auth-token')
      return response
    }

    if (url.pathname === '/get-session') {
      return jsonResponse(sessionPayload())
    }

    if (url.pathname === '/sign-out') {
      return jsonResponse({ success: true }, { setCookies: [SIGN_OUT_SESSION_COOKIE] })
    }

    throw new Error(`Unexpected upstream request: ${url.toString()}`)
  })
}

function callsTo(pathname: string) {
  return fetchMock.mock.calls
    .map(([input, init]) => {
      const url = new URL(
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url,
      )
      return { url, init: init as RequestInit }
    })
    .filter((call) => call.url.pathname === pathname)
}

function loginRequest(
  username: string,
  password: string,
  ip: string,
  headers: Record<string, string> = {},
) {
  return new NextRequest('https://quartier.test/api/admin/login', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
      ...headers,
    },
    body: JSON.stringify({ username, password }),
  })
}

function superadminProfile() {
  return {
    id: 'neon-user-id',
    role: 'superadmin',
    community: null,
    display_name: 'Admin',
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  }
}

function residentProfile() {
  return {
    id: 'neon-user-id',
    role: 'resident',
    community: 'wogenau',
    display_name: null,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  }
}

const originalNodeEnv = process.env.NODE_ENV

function setNodeEnv(value: string | undefined) {
  const env = process.env as Record<string, string | undefined>

  if (value === undefined) {
    delete env.NODE_ENV
  } else {
    env.NODE_ENV = value
  }
}

beforeEach(() => {
  mocks.getUserProfile.mockReset()
  mocks.consumeRateLimit.mockReset()
  mocks.resetRateLimit.mockReset()
  mocks.consumeRateLimit.mockResolvedValue({
    allowed: true,
    remaining: 4,
    retryAfterSeconds: 900,
  })
  mocks.resetRateLimit.mockResolvedValue(undefined)
  fetchMock.mockReset()
  installDefaultFetch()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  setNodeEnv(originalNodeEnv)
})

describe('admin login route', () => {
  it('rejects an unknown username without calling Neon Auth', async () => {
    const response = await POST(loginRequest('unknown', 'secret', '203.0.113.31'))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anmeldedaten' })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mocks.getUserProfile).not.toHaveBeenCalled()
  })

  it('returns a generic error when Neon rejects the credentials', async () => {
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse(
        { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' },
        { status: 401 },
      ),
    )

    const response = await POST(loginRequest('Admin', 'wrong-password', '203.0.113.32'))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anmeldedaten' })
    expect(callsTo('/sign-in/email')).toHaveLength(1)
    expect(callsTo('/sign-out')).toHaveLength(0)
    expect(mocks.getUserProfile).not.toHaveBeenCalled()
  })

  it('forwards the managed-auth cookies and never exposes the session token', async () => {
    mocks.getUserProfile.mockResolvedValue(superadminProfile())

    const response = await POST(loginRequest('Admin', 'test123', '203.0.113.33'))

    expect(response.status).toBe(200)
    const text = await response.text()
    expect(JSON.parse(text)).toEqual({ success: true })
    expect(text).not.toContain('secret-session-token')
    expect(text).not.toContain('signed-session-token')

    const cookies = response.headers.getSetCookie()
    const sessionCookie = cookies.find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
    expect(sessionCookie).toBeDefined()
    expect(sessionCookie).toMatch(/HttpOnly/i)
    expect(sessionCookie).toMatch(/SameSite=Lax/i)
    expect(sessionCookie).toMatch(/Secure/i)
    expect(cookies.some((cookie) => cookie.startsWith(`${SESSION_DATA_COOKIE}=`))).toBe(true)

    const [signInCall] = callsTo('/sign-in/email')
    const signInHeaders = new Headers(signInCall.init.headers)
    expect(signInHeaders.get('origin')).toBe('https://quartier.test')
    expect(JSON.parse(signInCall.init.body as string)).toEqual({
      email: 'admin@quartier-admin.local',
      password: 'test123',
    })
    expect(mocks.getUserProfile).toHaveBeenCalledWith('neon-user-id')
  })

  it('signs out and clears the forwarded cookies when the profile is not an admin', async () => {
    mocks.getUserProfile.mockResolvedValue(residentProfile())

    const response = await POST(loginRequest('Wogenau', 'test123', '203.0.113.34'))

    expect(response.status).toBe(401)
    const text = await response.text()
    expect(JSON.parse(text)).toEqual({ error: 'Ungültige Anmeldedaten' })
    expect(text).not.toContain('secret-session-token')
    expect(text).not.toContain('signed-session-token')

    const [signOutCall] = callsTo('/sign-out')
    expect(signOutCall).toBeDefined()
    const signOutHeaders = new Headers(signOutCall.init.headers)
    expect(signOutHeaders.get('cookie')).toContain(`${SESSION_COOKIE}=signed-session-token`)

    const cookies = response.headers.getSetCookie()
    const sessionCookie = cookies.find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
    expect(sessionCookie).toBeDefined()
    expect(sessionCookie).toMatch(/Max-Age=0/i)
    expect(
      cookies.some(
        (cookie) =>
          cookie.startsWith(`${SESSION_DATA_COOKIE}=`) && /Max-Age=0/i.test(cookie),
      ),
    ).toBe(true)
    expect(cookies.some((cookie) => cookie.includes('signed-session-token'))).toBe(false)
  })

  it('clears cookies locally when the invalid-profile sign-out is unavailable', async () => {
    mocks.getUserProfile.mockResolvedValue(residentProfile())
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))

      if (url.pathname === '/sign-in/email') {
        return jsonResponse(
          {
            redirect: false,
            token: 'secret-session-token',
            url: null,
            user: { id: 'neon-user-id' },
          },
          { setCookies: [SIGN_IN_SESSION_COOKIE] },
        )
      }

      if (url.pathname === '/get-session') {
        return jsonResponse(sessionPayload())
      }

      if (url.pathname === '/sign-out') {
        return jsonResponse({ message: 'unavailable' }, { status: 503 })
      }

      throw new Error(`Unexpected upstream request: ${url.toString()}`)
    })

    const response = await POST(loginRequest('Wogenau', 'test123', '203.0.113.35'))

    expect(response.status).toBe(401)
    const cookies = response.headers.getSetCookie()
    expect(
      cookies.find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`)),
    ).toMatch(/Max-Age=0/i)
    expect(
      cookies.find((cookie) => cookie.startsWith(`${SESSION_DATA_COOKIE}=`)),
    ).toMatch(/Max-Age=0/i)
    expect(cookies.some((cookie) => cookie.includes('signed-session-token'))).toBe(false)
  })

  it('signs out and clears cookies when the sign-in response has no user', async () => {
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse(
        { redirect: false, token: 'secret-session-token', url: null },
        { setCookies: [SIGN_IN_SESSION_COOKIE] },
      ),
    )

    const response = await POST(loginRequest('Wogenau', 'test123', '203.0.113.36'))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anmeldedaten' })
    expect(callsTo('/sign-out')).toHaveLength(1)
    expect(mocks.getUserProfile).not.toHaveBeenCalled()
    expect(
      response.headers
        .getSetCookie()
        .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`)),
    ).toMatch(/Max-Age=0/i)
  })

  it('rate limits repeated attempts before contacting Neon Auth', async () => {
    let attempts = 0
    mocks.consumeRateLimit.mockImplementation(async (key: string) => {
      if (key.startsWith('admin-login-ip:')) {
        return { allowed: true, remaining: 19, retryAfterSeconds: 60 }
      }

      attempts += 1
      return attempts > 5
        ? { allowed: false, remaining: 0, retryAfterSeconds: 120 }
        : { allowed: true, remaining: 5 - attempts, retryAfterSeconds: 900 }
    })

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await POST(loginRequest('unknown', 'secret', '203.0.113.37'))
      expect(response.status).toBe(401)
    }

    const response = await POST(loginRequest('unknown', 'secret', '203.0.113.37'))

    expect(response.status).toBe(429)
    // The account bucket denies while the allowed IP bucket resets later, so the
    // larger of the two Retry-After values is returned.
    expect(response.headers.get('retry-after')).toBe('120')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('consumes and resets the IP-only and account buckets', async () => {
    mocks.getUserProfile.mockResolvedValue(superadminProfile())

    const response = await POST(loginRequest('Admin', 'test123', '203.0.113.42'))

    expect(response.status).toBe(200)

    const consumedKeys = mocks.consumeRateLimit.mock.calls.map(([key]) => key)
    expect(consumedKeys).toEqual([
      'admin-login-ip:203.0.113.42',
      'admin-login:203.0.113.42:admin',
    ])

    const resetKeys = mocks.resetRateLimit.mock.calls.map(([key]) => key)
    expect(resetKeys).toEqual([
      'admin-login-ip:203.0.113.42',
      'admin-login:203.0.113.42:admin',
    ])
  })

  it('counts missing usernames in the account bucket', async () => {
    const response = await POST(loginRequest('', 'secret', '203.0.113.43'))

    expect(response.status).toBe(401)
    const consumedKeys = mocks.consumeRateLimit.mock.calls.map(([key]) => key)
    expect(consumedKeys).toContain('admin-login:203.0.113.43:unknown')
  })

  it('stops username rotation with the IP-only bucket', async () => {
    let ipAttempts = 0
    const accountAttempts = new Map<string, number>()

    mocks.consumeRateLimit.mockImplementation(
      async (key: string, options: { max: number }) => {
        if (key.startsWith('admin-login-ip:')) {
          ipAttempts += 1
          return ipAttempts > 20
            ? { allowed: false, remaining: 0, retryAfterSeconds: 600 }
            : {
                allowed: true,
                remaining: Math.max(20 - ipAttempts, 0),
                retryAfterSeconds: 600,
              }
        }

        const attempt = (accountAttempts.get(key) ?? 0) + 1
        accountAttempts.set(key, attempt)

        return attempt > options.max
          ? { allowed: false, remaining: 0, retryAfterSeconds: 300 }
          : { allowed: true, remaining: options.max - attempt, retryAfterSeconds: 300 }
      },
    )

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await POST(
        loginRequest(`rotating-${attempt}`, 'secret', '203.0.113.44'),
      )
      expect(response.status).toBe(401)
    }

    const blocked = await POST(loginRequest('rotating-20', 'secret', '203.0.113.44'))

    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('retry-after')).toBe('600')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not consume the account bucket or call auth after an IP denial', async () => {
    mocks.consumeRateLimit.mockImplementation(async (key: string) => {
      if (key.startsWith('admin-login-ip:')) {
        return { allowed: false, remaining: 0, retryAfterSeconds: 900 }
      }

      return { allowed: true, remaining: 4, retryAfterSeconds: 900 }
    })

    const response = await POST(loginRequest('Admin', 'test123', '203.0.113.45'))

    expect(response.status).toBe(429)
    // An IP denial must use the IP bucket's own Retry-After and must not touch
    // the account bucket, otherwise rotating usernames keeps creating rows.
    expect(response.headers.get('retry-after')).toBe('900')
    expect(mocks.consumeRateLimit.mock.calls.map(([key]) => key)).toEqual([
      'admin-login-ip:203.0.113.45',
    ])
    expect(mocks.resetRateLimit).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mocks.getUserProfile).not.toHaveBeenCalled()
  })

  it('does not create account buckets for rotated usernames once the IP is blocked', async () => {
    let ipAttempts = 0
    mocks.consumeRateLimit.mockImplementation(async (key: string) => {
      if (!key.startsWith('admin-login-ip:')) {
        return { allowed: true, remaining: 4, retryAfterSeconds: 900 }
      }

      ipAttempts += 1
      return ipAttempts > 1
        ? { allowed: false, remaining: 0, retryAfterSeconds: 900 }
        : { allowed: true, remaining: 19, retryAfterSeconds: 900 }
    })

    const first = await POST(loginRequest('rotating-one', 'secret', '203.0.113.46'))
    const second = await POST(loginRequest('rotating-two', 'secret', '203.0.113.46'))

    expect(first.status).toBe(401)
    expect(second.status).toBe(429)
    expect(mocks.consumeRateLimit.mock.calls.map(([key]) => key)).toEqual([
      'admin-login-ip:203.0.113.46',
      'admin-login:203.0.113.46:rotating-one',
      'admin-login-ip:203.0.113.46',
    ])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns the maximum Retry-After when the account bucket denies', async () => {
    mocks.consumeRateLimit.mockImplementation(async (key: string) => {
      if (key.startsWith('admin-login-ip:')) {
        return { allowed: true, remaining: 19, retryAfterSeconds: 60 }
      }

      return { allowed: false, remaining: 0, retryAfterSeconds: 120 }
    })

    const response = await POST(loginRequest('Admin', 'test123', '203.0.113.47'))

    expect(response.status).toBe(429)
    // The account bucket denies later than the allowed IP bucket resets, so the
    // larger Retry-After value is returned.
    expect(response.headers.get('retry-after')).toBe('120')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a hostile origin before parsing credentials or calling Neon Auth', async () => {
    const response = await POST(
      loginRequest('Admin', 'test123', '203.0.113.38', {
        origin: 'https://evil.example.test',
      }),
    )

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anfrageherkunft' })
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mocks.getUserProfile).not.toHaveBeenCalled()
  })

  it('rejects a production request without origin information', async () => {
    setNodeEnv('production')

    const response = await POST(loginRequest('Admin', 'test123', '203.0.113.39'))

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anfrageherkunft' })
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('accepts a same-origin browser login', async () => {
    mocks.getUserProfile.mockResolvedValue(superadminProfile())

    const response = await POST(
      loginRequest('Admin', 'test123', '203.0.113.40', {
        origin: 'https://quartier.test',
      }),
    )

    expect(response.status).toBe(200)
    expect(callsTo('/sign-in/email')).toHaveLength(1)
  })

  it('fails closed with a generic 500 when the durable limiter is unavailable', async () => {
    mocks.consumeRateLimit.mockRejectedValueOnce(new Error('database unavailable'))

    const response = await POST(loginRequest('Admin', 'test123', '203.0.113.41'))

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mocks.getUserProfile).not.toHaveBeenCalled()
  })
})
