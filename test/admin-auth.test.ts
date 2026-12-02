import { describe, expect, it } from 'vitest'
import { getAdminAccessFromProfile } from '@/lib/auth/admin'
import type { UserProfileRow } from '@/lib/db/types'

function profile(overrides: Partial<UserProfileRow> = {}): UserProfileRow {
  return {
    id: 'opaque-neon-user-id',
    role: 'resident',
    community: null,
    display_name: null,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  }
}

describe('getAdminAccessFromProfile', () => {
  it('accepts an explicit community_admin with a valid community', () => {
    const access = getAdminAccessFromProfile(profile({
      role: 'community_admin',
      community: 'wogenau',
    }))

    expect(access).toEqual({
      role: 'community_admin',
      community: 'wogenau',
      isSuperadmin: false,
      isCommunityAdmin: true,
    })
  })

  it('accepts an explicit superadmin', () => {
    const access = getAdminAccessFromProfile(profile({
      role: 'superadmin',
      community: 'wogenau',
    }))

    expect(access).toEqual({
      role: 'superadmin',
      community: 'wogenau',
      isSuperadmin: true,
      isCommunityAdmin: false,
    })
  })

  it('does not grant access from a community value alone', () => {
    const access = getAdminAccessFromProfile(profile({
      role: 'resident',
      community: 'wogenau',
    }))

    expect(access).toEqual({
      role: null,
      community: null,
      isSuperadmin: false,
      isCommunityAdmin: false,
    })
  })

  it('does not grant community_admin access without a community', () => {
    const access = getAdminAccessFromProfile(profile({
      role: 'community_admin',
      community: null,
    }))

    expect(access.role).toBeNull()
    expect(access.isCommunityAdmin).toBe(false)
  })

  it('does not grant community_admin access with an invalid community', () => {
    const access = getAdminAccessFromProfile(profile({
      role: 'community_admin',
      community: 'atlantis' as never,
    }))

    expect(access.role).toBeNull()
    expect(access.isCommunityAdmin).toBe(false)
  })

  it('does not grant access to a missing profile', () => {
    expect(getAdminAccessFromProfile(null)).toEqual({
      role: null,
      community: null,
      isSuperadmin: false,
      isCommunityAdmin: false,
    })
  })
})
