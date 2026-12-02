import { query } from '@/lib/db/pool'
import type {
  Community,
  UserProfileCreateInput,
  UserProfileRow,
  UserProfileUpdateInput,
  UserRole,
} from '@/lib/db/types'
import {
  addParam,
  firstOrNull,
  resolvePagination,
  type PaginationInput,
} from './shared'

const PROFILE_COLUMNS = [
  'id',
  'role',
  'community',
  'display_name',
  'created_at',
  'updated_at',
].join(', ')

export type UserProfileListOptions = PaginationInput & {
  role?: UserRole
  community?: Community
}

/**
 * Authorization model for the server-only database.
 *
 * `user_profiles.id` is the Neon Auth user id. The database is never exposed to
 * the browser, so role checks happen in server code before a repository call:
 *
 * - `resident`: may use resident features, no management rights.
 * - `community_admin`: manages exactly one community (`community` is required
 *   by a database check constraint).
 * - `superadmin`: manages every community.
 *
 * A community value alone must never grant management rights; the role must
 * explicitly be `community_admin` or `superadmin`.
 */
export function canManageCommunity(
  profile: UserProfileRow | null,
  community: Community,
): boolean {
  if (!profile) {
    return false
  }

  if (profile.role === 'superadmin') {
    return true
  }

  return profile.role === 'community_admin' && profile.community === community
}

export function isSuperadmin(profile: UserProfileRow | null): boolean {
  return profile?.role === 'superadmin'
}

export async function getUserProfile(id: string): Promise<UserProfileRow | null> {
  const { rows } = await query<UserProfileRow>(
    `SELECT ${PROFILE_COLUMNS} FROM user_profiles WHERE id = $1 LIMIT 1`,
    [id],
  )

  return firstOrNull(rows)
}

export async function listUserProfiles(
  options: UserProfileListOptions = {},
): Promise<UserProfileRow[]> {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.role) {
    conditions.push(`role = ${addParam(params, options.role)}`)
  }

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query<UserProfileRow>(
    `SELECT ${PROFILE_COLUMNS}
       FROM user_profiles
       ${where}
      ORDER BY created_at ASC, id ASC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function createUserProfile(
  input: UserProfileCreateInput,
): Promise<UserProfileRow> {
  const { rows } = await query<UserProfileRow>(
    `INSERT INTO user_profiles (id, role, community, display_name)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PROFILE_COLUMNS}`,
    [
      input.id,
      input.role ?? 'resident',
      input.community ?? null,
      input.display_name ?? null,
    ],
  )

  return rows[0]
}

/**
 * Profile changes are an administrative operation. Callers must verify that
 * the acting profile is a superadmin (role changes) or the matching
 * community_admin before invoking this function.
 */
export async function updateUserProfile(
  id: string,
  input: UserProfileUpdateInput,
): Promise<UserProfileRow | null> {
  const params: unknown[] = []
  const sets: string[] = []

  if (input.role !== undefined) sets.push(`role = ${addParam(params, input.role)}`)
  if (input.community !== undefined) {
    sets.push(`community = ${addParam(params, input.community)}`)
  }
  if (input.display_name !== undefined) {
    sets.push(`display_name = ${addParam(params, input.display_name)}`)
  }

  const idParam = addParam(params, id)

  if (sets.length === 0) {
    const { rows } = await query<UserProfileRow>(
      `SELECT ${PROFILE_COLUMNS} FROM user_profiles WHERE id = ${idParam} LIMIT 1`,
      params,
    )

    return firstOrNull(rows)
  }

  const { rows } = await query<UserProfileRow>(
    `UPDATE user_profiles
        SET ${sets.join(', ')}
      WHERE id = ${idParam}
      RETURNING ${PROFILE_COLUMNS}`,
    params,
  )

  return firstOrNull(rows)
}
