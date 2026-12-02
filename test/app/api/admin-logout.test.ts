import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/admin/logout/route'

const mocks = vi.hoisted(() => {
  const auth = {
    signOut: vi.fn(),
  }

  return {
    auth,
    getNeonAuth: vi.fn(() => auth),
  }
})

vi.mock('@/lib/auth/neon', () => ({
  getNeonAuth: mocks.getNeonAuth,
}))

const originalNodeEnv = process.env.NODE_ENV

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

describe('admin logout route', () => {
  afterEach(() => {
    mocks.getNeonAuth.mockClear()
    mocks.auth.signOut.mockReset()
    restoreNodeEnv()
  })

  it('signs out through Neon Auth and redirects to the admin login page', async () => {
    mocks.auth.signOut.mockResolvedValue(undefined)

    const response = await POST(new NextRequest('https://quartier.test/api/admin/logout', { method: 'POST' }))

    expect(mocks.auth.signOut).toHaveBeenCalledTimes(1)
    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://quartier.test/admin/login')
  })

  it('accepts a same-origin browser logout', async () => {
    mocks.auth.signOut.mockResolvedValue(undefined)

    const response = await POST(
      new NextRequest('https://quartier.test/api/admin/logout', {
        method: 'POST',
        headers: { origin: 'https://quartier.test' },
      }),
    )

    expect(response.status).toBe(303)
    expect(mocks.auth.signOut).toHaveBeenCalledTimes(1)
  })

  it('rejects a hostile origin before calling Neon Auth', async () => {
    const response = await POST(
      new NextRequest('https://quartier.test/api/admin/logout', {
        method: 'POST',
        headers: { origin: 'https://evil.example.test' },
      }),
    )

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anfrageherkunft' })
    expect(mocks.auth.signOut).not.toHaveBeenCalled()
  })

  it('rejects a production request without origin information', async () => {
    setNodeEnv('production')

    const response = await POST(
      new NextRequest('https://quartier.test/api/admin/logout', { method: 'POST' }),
    )

    expect(response.status).toBe(403)
    expect(mocks.auth.signOut).not.toHaveBeenCalled()
  })
})
