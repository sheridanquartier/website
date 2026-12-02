import { afterEach, describe, expect, it } from 'vitest'
import { signCookie, verifyCookie } from '@/lib/auth/cookies'
import { MIN_COOKIE_SECRET_LENGTH } from '@/lib/security/env'

const originalCookieSecret = process.env.COOKIE_SECRET

function restoreCookieSecret() {
  if (originalCookieSecret === undefined) {
    delete process.env.COOKIE_SECRET
  } else {
    process.env.COOKIE_SECRET = originalCookieSecret
  }
}

describe('auth cookies', () => {
  afterEach(() => {
    restoreCookieSecret()
  })

  it('signs and verifies payloads', async () => {
    const token = await signCookie({
      authenticated: true,
      sid: 'sid-123',
      ownerId: 'owner-456',
      timestamp: Date.now(),
    })

    const payload = await verifyCookie(token)

    expect(payload).not.toBeNull()
    expect(payload?.authenticated).toBe(true)
    expect(payload?.sid).toBe('sid-123')
    expect(payload?.ownerId).toBe('owner-456')
  })

  it('rejects tampered tokens', async () => {
    const token = await signCookie({
      authenticated: true,
      sid: 'sid-123',
      ownerId: 'owner-456',
      timestamp: Date.now(),
    })

    const [header, body, signature] = token.split('.')
    const tamperedSignature = `${signature.slice(0, -1)}${signature.endsWith('a') ? 'b' : 'a'}`
    const tampered = [header, body, tamperedSignature].join('.')
    const verified = await verifyCookie(tampered)

    expect(verified).toBeNull()
  })

  it('fails closed when COOKIE_SECRET is missing', async () => {
    await expect(
      signCookie({ authenticated: true, sid: 'sid-123', ownerId: 'owner-456' })
    ).resolves.toBeTruthy()

    delete process.env.COOKIE_SECRET

    await expect(
      signCookie({ authenticated: true, sid: 'sid-123', ownerId: 'owner-456' })
    ).rejects.toThrow(/COOKIE_SECRET/)
  })

  it('fails closed when COOKIE_SECRET is too short', async () => {
    process.env.COOKIE_SECRET = 'a'.repeat(MIN_COOKIE_SECRET_LENGTH - 1)

    await expect(
      signCookie({ authenticated: true, sid: 'sid-123', ownerId: 'owner-456' })
    ).rejects.toThrow(/COOKIE_SECRET/)
  })

  it('does not verify tokens when the secret is absent', async () => {
    const token = await signCookie({
      authenticated: true,
      sid: 'sid-123',
      ownerId: 'owner-456',
    })

    delete process.env.COOKIE_SECRET

    await expect(verifyCookie(token)).resolves.toBeNull()
  })
})
