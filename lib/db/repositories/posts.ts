import { query } from '@/lib/db/pool'
import type {
  Community,
  PostCreateInput,
  PostRow,
  PostType,
  PostUpdateInput,
  TimestampInput,
} from '@/lib/db/types'
import {
  addParam,
  firstOrNull,
  resolvePagination,
  type PaginationInput,
} from './shared'

const POST_COLUMNS = [
  'id',
  'title',
  'description',
  'type',
  'category',
  'offer',
  'seek',
  'image_url',
  'community',
  'contact_name',
  'contact_info',
  'expires_at',
  'created_by',
  'creator_session_id',
  'created_at',
  'updated_at',
].join(', ')

export type PostListOptions = PaginationInput & {
  community?: Community
  type?: PostType
  expiresAfter?: TimestampInput
}

async function listWithFilters(options: PostListOptions): Promise<PostRow[]> {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  if (options.type) {
    conditions.push(`type = ${addParam(params, options.type)}`)
  }

  if (options.expiresAfter) {
    conditions.push(`expires_at > ${addParam(params, options.expiresAfter)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query<PostRow>(
    `SELECT ${POST_COLUMNS}
       FROM posts
       ${where}
      ORDER BY created_at DESC, id DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function listPosts(options: PostListOptions = {}): Promise<PostRow[]> {
  return listWithFilters(options)
}

export async function listActivePosts(
  options: PaginationInput & {
    community?: Community
    type?: PostType
    now?: TimestampInput
  } = {},
): Promise<PostRow[]> {
  return listWithFilters({
    ...options,
    expiresAfter: options.now ?? new Date(),
  })
}

export async function getPostById(id: string): Promise<PostRow | null> {
  const { rows } = await query<PostRow>(
    `SELECT ${POST_COLUMNS} FROM posts WHERE id = $1 LIMIT 1`,
    [id],
  )

  return firstOrNull(rows)
}

export async function createPost(input: PostCreateInput): Promise<PostRow> {
  const { rows } = await query<PostRow>(
    `INSERT INTO posts (
       title, description, type, category, offer, seek, image_url, community,
       contact_name, contact_info, expires_at, created_by, creator_session_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING ${POST_COLUMNS}`,
    [
      input.title,
      input.description,
      input.type,
      input.category,
      input.offer ?? null,
      input.seek ?? null,
      input.image_url ?? null,
      input.community,
      input.contact_name,
      input.contact_info,
      input.expires_at,
      input.created_by ?? null,
      input.creator_session_id,
    ],
  )

  return rows[0]
}

/**
 * Internal ownership is enforced by `creator_session_id` in the UPDATE itself.
 * A caller that has already validated an admin session can add an explicit
 * elevated method rather than weakening this query.
 */
export async function updatePost(
  id: string,
  creatorSessionId: string,
  input: PostUpdateInput,
): Promise<PostRow | null> {
  const params: unknown[] = []
  const sets: string[] = []

  if (input.title !== undefined) sets.push(`title = ${addParam(params, input.title)}`)
  if (input.description !== undefined) {
    sets.push(`description = ${addParam(params, input.description)}`)
  }
  if (input.type !== undefined) sets.push(`type = ${addParam(params, input.type)}`)
  if (input.category !== undefined) sets.push(`category = ${addParam(params, input.category)}`)
  if (input.offer !== undefined) sets.push(`offer = ${addParam(params, input.offer)}`)
  if (input.seek !== undefined) sets.push(`seek = ${addParam(params, input.seek)}`)
  if (input.image_url !== undefined) sets.push(`image_url = ${addParam(params, input.image_url)}`)
  if (input.community !== undefined) sets.push(`community = ${addParam(params, input.community)}`)
  if (input.contact_name !== undefined) {
    sets.push(`contact_name = ${addParam(params, input.contact_name)}`)
  }
  if (input.contact_info !== undefined) {
    sets.push(`contact_info = ${addParam(params, input.contact_info)}`)
  }
  if (input.expires_at !== undefined) {
    sets.push(`expires_at = ${addParam(params, input.expires_at)}`)
  }

  const idParam = addParam(params, id)
  const ownerParam = addParam(params, creatorSessionId)

  if (sets.length === 0) {
    const { rows } = await query<PostRow>(
      `SELECT ${POST_COLUMNS}
         FROM posts
        WHERE id = ${idParam} AND creator_session_id = ${ownerParam}
        LIMIT 1`,
      params,
    )

    return firstOrNull(rows)
  }

  const { rows } = await query<PostRow>(
    `UPDATE posts
        SET ${sets.join(', ')}
      WHERE id = ${idParam} AND creator_session_id = ${ownerParam}
      RETURNING ${POST_COLUMNS}`,
    params,
  )

  return firstOrNull(rows)
}

export async function deletePost(id: string, creatorSessionId: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM posts WHERE id = $1 AND creator_session_id = $2',
    [id, creatorSessionId],
  )

  return (rowCount ?? 0) > 0
}
