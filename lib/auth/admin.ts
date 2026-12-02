import { COMMUNITIES, type CommunityId } from '@/lib/constants'
import type { UserProfileRow } from '@/lib/db/types'

export type AdminRole = 'community_admin' | 'superadmin'

export interface AdminAccess {
  role: AdminRole | null
  community: CommunityId | null
  isSuperadmin: boolean
  isCommunityAdmin: boolean
}

const ADMIN_ROLES = new Set<AdminRole>(['community_admin', 'superadmin'])
const COMMUNITY_IDS = new Set<string>(Object.keys(COMMUNITIES))

function isAdminRole(value: string): value is AdminRole {
  return ADMIN_ROLES.has(value as AdminRole)
}

function isCommunityId(value: string): value is CommunityId {
  return COMMUNITY_IDS.has(value)
}

function noAdminAccess(): AdminAccess {
  return {
    role: null,
    community: null,
    isSuperadmin: false,
    isCommunityAdmin: false,
  }
}

/**
 * Maps a server-side `public.user_profiles` row to admin access.
 *
 * Neon session validity alone never grants access. The role must be an explicit
 * `community_admin` (with a valid community) or `superadmin`; a community value
 * without a role is ignored.
 */
export function getAdminAccessFromProfile(profile: UserProfileRow | null): AdminAccess {
  if (!profile || !isAdminRole(profile.role)) {
    return noAdminAccess()
  }

  const community = profile.community && isCommunityId(profile.community)
    ? profile.community
    : null

  if (profile.role === 'superadmin') {
    return {
      role: profile.role,
      community,
      isSuperadmin: true,
      isCommunityAdmin: false,
    }
  }

  if (community) {
    return {
      role: profile.role,
      community,
      isSuperadmin: false,
      isCommunityAdmin: true,
    }
  }

  return noAdminAccess()
}
