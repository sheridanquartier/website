import type { NextResponse } from 'next/server'
import { auth } from '@/lib/auth/neon'
import { getAdminAccessFromProfile, type AdminAccess } from '@/lib/auth/admin'
import { getUserProfile } from '@/lib/db/repositories/users'
import type { Community, UserProfileRow } from '@/lib/db/types'
import { errorResponse, logServerError } from './errors'

interface SessionUser {
  id: string
}

export interface AdminActor {
  user: SessionUser
  profile: UserProfileRow
  access: AdminAccess
  /** Community scope for a community admin; null for a superadmin. */
  community: Community | null
}

export type AdminAuthResult =
  | { ok: true; actor: AdminActor }
  | { ok: false; response: NextResponse }

/**
 * The Neon auth module exports a lazy proxy, so importing it never validates
 * the environment. Every route performs its own server-side session lookup.
 */
export function getServerAuth() {
  return auth
}

async function loadAdminActor(): Promise<
  | { ok: true; actor: AdminActor }
  | { ok: false; reason: 'unauthenticated' | 'forbidden' }
> {
  const { data: session } = await getServerAuth().getSession()
  const user = session?.user

  if (!user?.id) {
    return { ok: false, reason: 'unauthenticated' }
  }

  const profile = await getUserProfile(user.id)
  const access = getAdminAccessFromProfile(profile)

  if (!access.role) {
    return { ok: false, reason: 'forbidden' }
  }

  return {
    ok: true,
    actor: {
      user: { id: user.id },
      profile: profile as UserProfileRow,
      access,
      community: access.community,
    },
  }
}

/**
 * Server-only admin gate for route handlers. A valid Neon session is never
 * sufficient on its own: the server-side profile must explicitly grant
 * `community_admin` (with community) or `superadmin`.
 */
export async function requireAdmin(): Promise<AdminAuthResult> {
  try {
    const result = await loadAdminActor()

    if (!result.ok) {
      return {
        ok: false,
        response:
          result.reason === 'unauthenticated'
            ? errorResponse('Nicht autorisiert', 401)
            : errorResponse('Keine Berechtigung', 403),
      }
    }

    return result
  } catch (error) {
    logServerError('admin authentication', error)
    return { ok: false, response: errorResponse('Interner Serverfehler', 500) }
  }
}

/**
 * Variant for server components that have no HTTP response to return. Returns
 * null for missing/invalid access and lets unexpected failures surface.
 */
export async function getAdminActor(): Promise<AdminActor | null> {
  const result = await loadAdminActor()
  return result.ok ? result.actor : null
}
