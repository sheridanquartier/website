import { query } from '@/lib/db/pool'
import type {
  Community,
  LendCategory,
  LendItemCreateInput,
  LendItemRow,
  LendItemUpdateInput,
} from '@/lib/db/types'
import {
  addParam,
  firstOrNull,
  resolvePagination,
  type PaginationInput,
} from './shared'

const LEND_COLUMNS = [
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

export type LendListOptions = PaginationInput & {
  community?: Community
  category?: LendCategory
  available?: boolean
}

export async function listLendItems(options: LendListOptions = {}): Promise<LendItemRow[]> {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  if (options.category) {
    conditions.push(`category = ${addParam(params, options.category)}`)
  }

  if (options.available !== undefined) {
    conditions.push(`available = ${addParam(params, options.available)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query<LendItemRow>(
    `SELECT ${LEND_COLUMNS}
       FROM lend_items
       ${where}
      ORDER BY created_at DESC, id DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function getLendItemById(id: string): Promise<LendItemRow | null> {
  const { rows } = await query<LendItemRow>(
    `SELECT ${LEND_COLUMNS} FROM lend_items WHERE id = $1 LIMIT 1`,
    [id],
  )

  return firstOrNull(rows)
}

export async function createLendItem(input: LendItemCreateInput): Promise<LendItemRow> {
  const { rows } = await query<LendItemRow>(
    `INSERT INTO lend_items (
       name, description, category, image_url, community, available, contact,
       created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${LEND_COLUMNS}`,
    [
      input.name,
      input.description ?? null,
      input.category,
      input.image_url ?? null,
      input.community,
      input.available ?? true,
      input.contact ?? null,
      input.created_by,
    ],
  )

  return rows[0]
}

/**
 * Owner-scoped update. Admin actions must perform their role/community check in
 * the server layer before using an elevated repository method.
 */
export async function updateLendItem(
  id: string,
  createdBy: string,
  input: LendItemUpdateInput,
): Promise<LendItemRow | null> {
  const params: unknown[] = []
  const sets: string[] = []

  if (input.name !== undefined) sets.push(`name = ${addParam(params, input.name)}`)
  if (input.description !== undefined) {
    sets.push(`description = ${addParam(params, input.description)}`)
  }
  if (input.category !== undefined) sets.push(`category = ${addParam(params, input.category)}`)
  if (input.image_url !== undefined) sets.push(`image_url = ${addParam(params, input.image_url)}`)
  if (input.community !== undefined) sets.push(`community = ${addParam(params, input.community)}`)
  if (input.available !== undefined) sets.push(`available = ${addParam(params, input.available)}`)
  if (input.contact !== undefined) sets.push(`contact = ${addParam(params, input.contact)}`)

  const idParam = addParam(params, id)
  const ownerParam = addParam(params, createdBy)

  if (sets.length === 0) {
    const { rows } = await query<LendItemRow>(
      `SELECT ${LEND_COLUMNS}
         FROM lend_items
        WHERE id = ${idParam} AND created_by = ${ownerParam}
        LIMIT 1`,
      params,
    )

    return firstOrNull(rows)
  }

  const { rows } = await query<LendItemRow>(
    `UPDATE lend_items
        SET ${sets.join(', ')}
      WHERE id = ${idParam} AND created_by = ${ownerParam}
      RETURNING ${LEND_COLUMNS}`,
    params,
  )

  return firstOrNull(rows)
}

export async function setLendItemAvailability(
  id: string,
  createdBy: string,
  available: boolean,
): Promise<LendItemRow | null> {
  const { rows } = await query<LendItemRow>(
    `UPDATE lend_items
        SET available = $1
      WHERE id = $2 AND created_by = $3
      RETURNING ${LEND_COLUMNS}`,
    [available, id, createdBy],
  )

  return firstOrNull(rows)
}

export async function deleteLendItem(id: string, createdBy: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM lend_items WHERE id = $1 AND created_by = $2',
    [id, createdBy],
  )

  return (rowCount ?? 0) > 0
}
