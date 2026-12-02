import { query } from '@/lib/db/pool'
import type {
  Community,
  TimestampInput,
  TradeCreateInput,
  TradeRow,
  TradeType,
  TradeUpdateInput,
} from '@/lib/db/types'
import {
  addParam,
  firstOrNull,
  resolvePagination,
  type PaginationInput,
} from './shared'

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

export const SKILL_TYPES = ['skill-angebot', 'skill-gesuch'] as const satisfies readonly TradeType[]

export type TradeListOptions = PaginationInput & {
  community?: Community
  types?: readonly TradeType[]
  expiresAfter?: TimestampInput
}

async function listWithFilters(options: TradeListOptions): Promise<TradeRow[]> {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  if (options.types && options.types.length > 0) {
    const placeholders = options.types.map((type) => addParam(params, type))
    conditions.push(`type IN (${placeholders.join(', ')})`)
  }

  if (options.expiresAfter) {
    conditions.push(`expires_at > ${addParam(params, options.expiresAfter)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query<TradeRow>(
    `SELECT ${TRADE_COLUMNS}
       FROM trades
       ${where}
      ORDER BY created_at DESC, id DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function listTrades(options: TradeListOptions = {}): Promise<TradeRow[]> {
  return listWithFilters(options)
}

export async function listActiveTrades(
  options: PaginationInput & {
    community?: Community
    types?: readonly TradeType[]
    now?: TimestampInput
  } = {},
): Promise<TradeRow[]> {
  return listWithFilters({
    ...options,
    expiresAfter: options.now ?? new Date(),
  })
}

export async function listActiveSkills(
  options: PaginationInput & { community?: Community; now?: TimestampInput } = {},
): Promise<TradeRow[]> {
  return listActiveTrades({
    ...options,
    types: SKILL_TYPES,
  })
}

export async function getTradeById(id: string): Promise<TradeRow | null> {
  const { rows } = await query<TradeRow>(
    `SELECT ${TRADE_COLUMNS} FROM trades WHERE id = $1 LIMIT 1`,
    [id],
  )

  return firstOrNull(rows)
}

export async function createTrade(input: TradeCreateInput): Promise<TradeRow> {
  const { rows } = await query<TradeRow>(
    `INSERT INTO trades (
       title, description, type, offer, seek, image_url, community,
       contact_name, contact_info, expires_at, created_by, creator_session_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING ${TRADE_COLUMNS}`,
    [
      input.title,
      input.description,
      input.type,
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
 */
export async function updateTrade(
  id: string,
  creatorSessionId: string,
  input: TradeUpdateInput,
): Promise<TradeRow | null> {
  const params: unknown[] = []
  const sets: string[] = []

  if (input.title !== undefined) sets.push(`title = ${addParam(params, input.title)}`)
  if (input.description !== undefined) {
    sets.push(`description = ${addParam(params, input.description)}`)
  }
  if (input.type !== undefined) sets.push(`type = ${addParam(params, input.type)}`)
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
    const { rows } = await query<TradeRow>(
      `SELECT ${TRADE_COLUMNS}
         FROM trades
        WHERE id = ${idParam} AND creator_session_id = ${ownerParam}
        LIMIT 1`,
      params,
    )

    return firstOrNull(rows)
  }

  const { rows } = await query<TradeRow>(
    `UPDATE trades
        SET ${sets.join(', ')}
      WHERE id = ${idParam} AND creator_session_id = ${ownerParam}
      RETURNING ${TRADE_COLUMNS}`,
    params,
  )

  return firstOrNull(rows)
}

export async function deleteTrade(id: string, creatorSessionId: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM trades WHERE id = $1 AND creator_session_id = $2',
    [id, creatorSessionId],
  )

  return (rowCount ?? 0) > 0
}
