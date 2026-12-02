import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockCookieStore } = vi.hoisted(() => ({
  mockCookieStore: {
    get: vi.fn(),
  },
}))

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => mockCookieStore),
}))

import { signCookie } from '@/lib/auth/cookies'
import { getInternalOwner, getInternalSession } from '@/lib/auth/internal'

function setCookieValues(values: Record<string, string>) {
  mockCookieStore.get.mockImplementation((name: string) => {
    const value = values[name]
    return value === undefined ? undefined : { name, value }
  })
}

async function signSession(ownerId: string) {
  return signCookie({ authenticated: true, sid: 'sid-1', ownerId, timestamp: Date.now() })
}

describe('internal session and owner identity', () => {
  beforeEach(() => {
    mockCookieStore.get.mockReset()
  })

  it('derives the owner id from the signed session, ignoring quartier_owner', async () => {
    const sessionToken = await signSession('session-owner')
    const legacyOwnerToken = await signCookie({ ownerId: 'cookie-owner' })

    setCookieValues({
      quartier_session: sessionToken,
      quartier_owner: legacyOwnerToken,
    })

    await expect(getInternalSession()).resolves.toMatchObject({
      authenticated: true,
      sid: 'sid-1',
      ownerId: 'session-owner',
    })
    await expect(getInternalOwner()).resolves.toBe('session-owner')
  })

  it('does not trust a standalone quartier_owner cookie', async () => {
    const legacyOwnerToken = await signCookie({ ownerId: 'cookie-owner' })

    setCookieValues({ quartier_owner: legacyOwnerToken })

    await expect(getInternalSession()).resolves.toBeNull()
    await expect(getInternalOwner()).resolves.toBeNull()
  })

  it('requires an authenticated session with a sid', async () => {
    const withoutSid = await signCookie({ authenticated: true, ownerId: 'session-owner' })

    setCookieValues({ quartier_session: withoutSid })

    await expect(getInternalSession()).resolves.toBeNull()
    await expect(getInternalOwner()).resolves.toBeNull()
  })

  it('requires the session to be authenticated', async () => {
    const unauthenticated = await signCookie({
      authenticated: false,
      sid: 'sid-1',
      ownerId: 'session-owner',
    })

    setCookieValues({ quartier_session: unauthenticated })

    await expect(getInternalSession()).resolves.toBeNull()
    await expect(getInternalOwner()).resolves.toBeNull()
  })

  it('rejects tampered session tokens', async () => {
    const sessionToken = await signSession('session-owner')
    const [header, body, signature] = sessionToken.split('.')
    const tampered = [header, body, `${signature.slice(0, -1)}x`].join('.')

    setCookieValues({ quartier_session: tampered })

    await expect(getInternalSession()).resolves.toBeNull()
  })
})
