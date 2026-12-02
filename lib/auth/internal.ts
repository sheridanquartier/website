import { cookies } from 'next/headers'
import { verifyCookie } from '@/lib/auth/cookies'
import { assertServerOnly } from '@/lib/security/serverOnly'

assertServerOnly('lib/auth/internal')

interface InternalCookiePayload {
  authenticated?: boolean
  sid?: string
  ownerId?: string
}

async function readPayload(cookieName: string): Promise<InternalCookiePayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(cookieName)?.value

  if (!token) {
    return null
  }

  return await verifyCookie(token) as InternalCookiePayload | null
}

export async function getInternalSession() {
  const payload = await readPayload('quartier_session')

  if (!payload?.authenticated || !payload.sid) {
    return null
  }

  return payload
}

/**
 * The owner identity is bound to the authenticated session token. The legacy
 * `quartier_owner` cookie is still written for backwards compatibility, but it
 * is never trusted as an independent identity source.
 */
export async function getInternalOwner() {
  const session = await getInternalSession()
  return session?.ownerId ?? null
}
