import type { QueryResultRow } from 'pg'
import { query } from '@/lib/db/pool'
import { addParam, firstOrNull } from '@/lib/db/repositories/shared'
import type {
  BlogPostRow,
  BlogPostUpdateInput,
  Community,
  EventRow,
  EventUpdateInput,
  LendItemRow,
  LendItemUpdateInput,
  PostRow,
  PostUpdateInput,
  TradeRow,
  TradeUpdateInput,
} from '@/lib/db/types'

/**
 * Elevated admin mutations live here because the resident repositories are
 * deliberately owner-scoped. Every statement is parameterized and every
 * community-admin operation also filters by the actor's community in SQL.
 */

const BLOG_POST_COLUMNS = [
  'id',
  'title',
  'slug',
  'content',
  'excerpt',
  'image_url',
  'published',
  'published_at',
  'community',
  'created_by',
  'created_at',
  'updated_at',
].join(', ')

const EVENT_COLUMNS = [
  'id',
  'title',
  'description',
  'location',
  'starts_at',
  'ends_at',
  'community',
  'created_by',
  'created_at',
  'updated_at',
].join(', ')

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

const TRADE_COLUMNS = [
  'id',
  'title',
  'description',
  'type',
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

const LEND_ITEM_COLUMNS = [
  'id',
  'name',
  'description',
  'category',
  'image_url',
  'community',
  'available',
  'contact',
  'created_by',
  'created_at',
  'updated_at',
].join(', ')

const BLOG_COLUMNS = new Set([
  'title',
  'slug',
  'content',
  'excerpt',
  'image_url',
  'published',
  'published_at',
  'community',
])

const EVENT_COLUMNS_ALLOWED = new Set([
  'title',
  'description',
  'location',
  'starts_at',
  'ends_at',
  'community',
])

const POST_COLUMNS_ALLOWED = new Set([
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
])

const TRADE_COLUMNS_ALLOWED = POST_COLUMNS_ALLOWED

const LEND_COLUMNS_ALLOWED = new Set([
  'name',
  'description',
  'category',
  'image_url',
  'community',
  'available',
  'contact',
])

async function updateScoped<TRow extends QueryResultRow>(
  table: string,
  returningColumns: string,
  allowedColumns: Set<string>,
  id: string,
  community: Community | null,
  input: Record<string, unknown>,
): Promise<TRow | null> {
  const params: unknown[] = []
  const sets: string[] = []

  for (const [column, value] of Object.entries(input)) {
    if (value === undefined || !allowedColumns.has(column)) {
      continue
    }

    sets.push(`${column} = ${addParam(params, value)}`)
  }

  if (sets.length === 0) {
    return null
  }

  const idParam = addParam(params, id)
  const conditions = [`id = ${idParam}`]

  if (community) {
    conditions.push(`community = ${addParam(params, community)}`)
  }

  const { rows } = await query<TRow>(
    `UPDATE ${table}
        SET ${sets.join(', ')}
      WHERE ${conditions.join(' AND ')}
      RETURNING ${returningColumns}`,
    params,
  )

  return firstOrNull(rows)
}

async function deleteScoped(
  table: string,
  id: string,
  community: Community | null,
): Promise<boolean> {
  const params: unknown[] = [id]
  let where = 'id = $1'

  if (community) {
    params.push(community)
    where += ' AND community = $2'
  }

  const { rowCount } = await query(`DELETE FROM ${table} WHERE ${where}`, params)
  return (rowCount ?? 0) > 0
}

export async function adminUpdateBlogPost(
  id: string,
  community: Community | null,
  input: BlogPostUpdateInput,
): Promise<BlogPostRow | null> {
  return updateScoped<BlogPostRow>(
    'blog_posts',
    BLOG_POST_COLUMNS,
    BLOG_COLUMNS,
    id,
    community,
    input as Record<string, unknown>,
  )
}

export async function adminDeleteBlogPost(
  id: string,
  community: Community | null,
): Promise<boolean> {
  return deleteScoped('blog_posts', id, community)
}

export async function adminUpdateEvent(
  id: string,
  community: Community | null,
  input: EventUpdateInput,
): Promise<EventRow | null> {
  return updateScoped<EventRow>(
    'events',
    EVENT_COLUMNS,
    EVENT_COLUMNS_ALLOWED,
    id,
    community,
    input as Record<string, unknown>,
  )
}

export async function adminDeleteEvent(
  id: string,
  community: Community | null,
): Promise<boolean> {
  return deleteScoped('events', id, community)
}

export async function adminUpdatePost(
  id: string,
  community: Community | null,
  input: PostUpdateInput,
): Promise<PostRow | null> {
  return updateScoped<PostRow>(
    'posts',
    POST_COLUMNS,
    POST_COLUMNS_ALLOWED,
    id,
    community,
    input as Record<string, unknown>,
  )
}

export async function adminDeletePost(
  id: string,
  community: Community | null,
): Promise<boolean> {
  return deleteScoped('posts', id, community)
}

export async function adminUpdateTrade(
  id: string,
  community: Community | null,
  input: TradeUpdateInput,
): Promise<TradeRow | null> {
  return updateScoped<TradeRow>(
    'trades',
    TRADE_COLUMNS,
    TRADE_COLUMNS_ALLOWED,
    id,
    community,
    input as Record<string, unknown>,
  )
}

export async function adminDeleteTrade(
  id: string,
  community: Community | null,
): Promise<boolean> {
  return deleteScoped('trades', id, community)
}

export async function adminUpdateLendItem(
  id: string,
  community: Community | null,
  input: LendItemUpdateInput,
): Promise<LendItemRow | null> {
  return updateScoped<LendItemRow>(
    'lend_items',
    LEND_ITEM_COLUMNS,
    LEND_COLUMNS_ALLOWED,
    id,
    community,
    input as Record<string, unknown>,
  )
}

export async function adminDeleteLendItem(
  id: string,
  community: Community | null,
): Promise<boolean> {
  return deleteScoped('lend_items', id, community)
}
