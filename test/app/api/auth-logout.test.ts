import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it } from 'vitest'
import { POST } from '@/app/api/auth/logout/route'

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

describe('internal auth logout route', () => {
  afterEach(() => {
    restoreNodeEnv()
  })

  it('redirects back to the current host and clears auth cookies', async () => {
    const response = await POST(new NextRequest('https://quartier.test/intern/dashboard'))

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://quartier.test/')
    expect(response.cookies.get('quartier_session')?.value).toBe('')
    expect(response.cookies.get('quartier_owner')?.value).toBe('')
  })

  it('accepts a same-origin browser logout', async () => {
    const response = await POST(
      new NextRequest('https://quartier.test/intern/dashboard', {
        method: 'POST',
        headers: { origin: 'https://quartier.test' },
      }),
    )

    expect(response.status).toBe(303)
    expect(response.cookies.get('quartier_session')?.value).toBe('')
  })

  it('rejects a hostile origin before clearing cookies', async () => {
    const response = await POST(
      new NextRequest('https://quartier.test/intern/dashboard', {
        method: 'POST',
        headers: { origin: 'https://evil.example.test' },
      }),
    )

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Ungültige Anfrageherkunft' })
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })

  it('rejects a production request without origin information', async () => {
    setNodeEnv('production')

    const response = await POST(
      new NextRequest('https://quartier.test/intern/dashboard', { method: 'POST' }),
    )

    expect(response.status).toBe(403)
    expect(response.cookies.get('quartier_session')).toBeUndefined()
  })
})
