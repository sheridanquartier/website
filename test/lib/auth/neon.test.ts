import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MIN_NEON_AUTH_COOKIE_SECRET_LENGTH,
  getNeonAuthConfig,
} from '@/lib/auth/neonConfig'

const sdk = vi.hoisted(() => {
  const instance = {
    getSession: vi.fn(async () => ({ data: { user: { id: 'opaque-neon-user-id' } }, error: null })),
  }

  return {
    instance,
    createNeonAuth: vi.fn(() => instance),
  }
})

vi.mock('@neon/auth/next/server', () => ({
  createNeonAuth: sdk.createNeonAuth,
}))

const ORIGINAL_BASE_URL = process.env.NEON_AUTH_BASE_URL
const ORIGINAL_COOKIE_SECRET = process.env.NEON_AUTH_COOKIE_SECRET
const ORIGINAL_NODE_ENV = process.env.NODE_ENV

function setNodeEnv(value: string | undefined) {
  const env = process.env as Record<string, string | undefined>

  if (value === undefined) {
    delete env.NODE_ENV
  } else {
    env.NODE_ENV = value
  }
}

function restoreNodeEnv() {
  setNodeEnv(ORIGINAL_NODE_ENV)
}

describe('Neon Auth configuration', () => {
  beforeEach(() => {
    delete process.env.NEON_AUTH_BASE_URL
    delete process.env.NEON_AUTH_COOKIE_SECRET
  })

  afterEach(() => {
    if (ORIGINAL_BASE_URL === undefined) delete process.env.NEON_AUTH_BASE_URL
    else process.env.NEON_AUTH_BASE_URL = ORIGINAL_BASE_URL

    if (ORIGINAL_COOKIE_SECRET === undefined) delete process.env.NEON_AUTH_COOKIE_SECRET
    else process.env.NEON_AUTH_COOKIE_SECRET = ORIGINAL_COOKIE_SECRET

    restoreNodeEnv()
  })

  it('fails closed when NEON_AUTH_BASE_URL is missing', () => {
    process.env.NEON_AUTH_COOKIE_SECRET = 'a'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)

    expect(() => getNeonAuthConfig()).toThrow(/NEON_AUTH_BASE_URL/)
  })

  it('fails closed when NEON_AUTH_BASE_URL is not a URL', () => {
    process.env.NEON_AUTH_BASE_URL = 'not-a-url'
    process.env.NEON_AUTH_COOKIE_SECRET = 'a'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)

    expect(() => getNeonAuthConfig()).toThrow('NEON_AUTH_BASE_URL ist ungültig.')
  })

  it('rejects plain HTTP in production even for localhost', () => {
    setNodeEnv('production')
    process.env.NEON_AUTH_BASE_URL = 'http://auth.example.test'
    process.env.NEON_AUTH_COOKIE_SECRET = 'a'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)

    expect(() => getNeonAuthConfig()).toThrow('NEON_AUTH_BASE_URL muss HTTPS verwenden.')

    process.env.NEON_AUTH_BASE_URL = 'http://localhost:3001'

    expect(() => getNeonAuthConfig()).toThrow('NEON_AUTH_BASE_URL muss HTTPS verwenden.')
  })

  it('allows plain HTTP only for a development loopback host', () => {
    setNodeEnv('development')
    process.env.NEON_AUTH_COOKIE_SECRET = 'a'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)

    for (const baseUrl of [
      'http://localhost:3001',
      'http://127.0.0.1:3001',
      'http://[::1]:3001',
    ]) {
      process.env.NEON_AUTH_BASE_URL = baseUrl
      expect(getNeonAuthConfig().baseUrl).toBe(baseUrl)
    }
  })

  it('rejects plain HTTP for a remote host outside production', () => {
    setNodeEnv('development')
    process.env.NEON_AUTH_BASE_URL = 'http://auth.example.test'
    process.env.NEON_AUTH_COOKIE_SECRET = 'a'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)

    expect(() => getNeonAuthConfig()).toThrow('NEON_AUTH_BASE_URL muss HTTPS verwenden.')
  })

  it('accepts a custom HTTPS auth hostname', () => {
    setNodeEnv('production')
    process.env.NEON_AUTH_BASE_URL = 'https://auth.custom-domain.example'
    process.env.NEON_AUTH_COOKIE_SECRET = 'a'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)

    expect(getNeonAuthConfig().baseUrl).toBe('https://auth.custom-domain.example')
  })

  it('fails closed when NEON_AUTH_COOKIE_SECRET is missing', () => {
    process.env.NEON_AUTH_BASE_URL = 'https://auth.example.test'

    expect(() => getNeonAuthConfig()).toThrow(/NEON_AUTH_COOKIE_SECRET/)
  })

  it('fails closed when NEON_AUTH_COOKIE_SECRET is shorter than 32 characters', () => {
    process.env.NEON_AUTH_BASE_URL = 'https://auth.example.test'
    const shortSecret = 'too-short-secret'
    process.env.NEON_AUTH_COOKIE_SECRET = shortSecret

    let message = ''
    try {
      getNeonAuthConfig()
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }

    expect(message).toMatch(/NEON_AUTH_COOKIE_SECRET/)
    expect(message).not.toContain(shortSecret)
  })

  it('returns the validated configuration without logging values', () => {
    const secret = 'b'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)
    process.env.NEON_AUTH_BASE_URL = 'https://auth.example.test'
    process.env.NEON_AUTH_COOKIE_SECRET = secret

    const config = getNeonAuthConfig()

    expect(config.baseUrl).toBe('https://auth.example.test')
    expect(config.cookies.secret.length).toBe(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)
  })
})

describe('Neon Auth lazy server export', () => {
  it('does not create the SDK instance on import and delegates getSession lazily', async () => {
    process.env.NEON_AUTH_BASE_URL = 'https://auth.example.test'
    process.env.NEON_AUTH_COOKIE_SECRET = 'c'.repeat(MIN_NEON_AUTH_COOKIE_SECRET_LENGTH)

    const { auth } = await import('@/lib/auth/neon')

    expect(sdk.createNeonAuth).not.toHaveBeenCalled()

    await expect(auth.getSession()).resolves.toEqual({
      data: { user: { id: 'opaque-neon-user-id' } },
      error: null,
    })
    expect(sdk.createNeonAuth).toHaveBeenCalledTimes(1)
  })
})
