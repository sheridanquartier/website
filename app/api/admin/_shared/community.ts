import type { NextResponse } from 'next/server'
import type { AdminAccess } from '@/lib/auth/admin'
import { COMMUNITIES } from '@/lib/constants'
import type { Community } from '@/lib/db/types'
import { errorResponse } from './errors'

const COMMUNITY_IDS = new Set<string>(Object.keys(COMMUNITIES))

export function isCommunity(value: unknown): value is Community {
  return typeof value === 'string' && COMMUNITY_IDS.has(value)
}

export type CommunityResult =
  | { ok: true; community: Community | null }
  | { ok: false; response: NextResponse }

/**
 * Read scope. Community admins are always forced to their own community, even
 * when they omit the filter. A superadmin may read all communities or one
 * explicitly selected valid community.
 */
export function resolveReadCommunity(
  access: AdminAccess,
  requested: string | null,
): CommunityResult {
  if (access.isSuperadmin) {
    if (!requested || requested === 'alle') {
      return { ok: true, community: null }
    }

    if (!isCommunity(requested)) {
      return { ok: false, response: errorResponse('Gemeinschaft ist ungültig', 400) }
    }

    return { ok: true, community: requested }
  }

  const own = access.community

  if (!own) {
    return { ok: false, response: errorResponse('Keine Berechtigung', 403) }
  }

  if (requested && requested !== 'alle' && requested !== own) {
    return { ok: false, response: errorResponse('Keine Berechtigung für diese Gemeinschaft', 403) }
  }

  return { ok: true, community: own }
}

/**
 * Write scope. Superadmins must provide a valid community when creating and
 * may omit it when updating (meaning "keep the current community"). Community
 * admins never control the community: their own community is always used.
 */
export function resolveWriteCommunity(
  access: AdminAccess,
  requested: unknown,
  options: { required?: boolean } = {},
): CommunityResult {
  if (access.isSuperadmin) {
    if (requested == null || requested === '') {
      if (options.required) {
        return { ok: false, response: errorResponse('Gemeinschaft ist erforderlich', 400) }
      }

      return { ok: true, community: null }
    }

    if (!isCommunity(requested)) {
      return { ok: false, response: errorResponse('Gemeinschaft ist ungültig', 400) }
    }

    return { ok: true, community: requested }
  }

  const own = access.community

  if (!own) {
    return { ok: false, response: errorResponse('Keine Berechtigung', 403) }
  }

  if (requested != null && requested !== '' && requested !== own) {
    return { ok: false, response: errorResponse('Keine Berechtigung für diese Gemeinschaft', 403) }
  }

  return { ok: true, community: own }
}

/**
 * Row-level authorization for an existing record.
 */
export function canManageRow(access: AdminAccess, community: Community): boolean {
  if (access.isSuperadmin) {
    return true
  }

  return access.isCommunityAdmin && access.community === community
}

export function rejectRowCommunity(access: AdminAccess, community: Community): NextResponse | null {
  if (canManageRow(access, community)) {
    return null
  }

  return errorResponse('Keine Berechtigung für diesen Eintrag', 403)
}
