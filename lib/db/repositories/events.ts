import { query } from '@/lib/db/pool'
import type {
  Community,
  EventCreateInput,
  EventRow,
  EventUpdateInput,
  TimestampInput,
} from '@/lib/db/types'
import {
  addParam,
  firstOrNull,
  resolvePagination,
  type PaginationInput,
} from './shared'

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

export type EventListOptions = PaginationInput & {
  community?: Community
  startsAfter?: TimestampInput
  startsBefore?: TimestampInput
}

export async function listEvents(options: EventListOptions = {}): Promise<EventRow[]> {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  if (options.startsAfter) {
    conditions.push(`starts_at >= ${addParam(params, options.startsAfter)}`)
  }

  if (options.startsBefore) {
    conditions.push(`starts_at <= ${addParam(params, options.startsBefore)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query<EventRow>(
    `SELECT ${EVENT_COLUMNS}
       FROM events
       ${where}
      ORDER BY starts_at ASC, id ASC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function listUpcomingEvents(
  options: PaginationInput & { community?: Community; from?: TimestampInput } = {},
): Promise<EventRow[]> {
  return listEvents({
    ...options,
    startsAfter: options.from ?? new Date(),
  })
}

export async function getEventById(id: string): Promise<EventRow | null> {
  const { rows } = await query<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 LIMIT 1`,
    [id],
  )

  return firstOrNull(rows)
}

export async function createEvent(input: EventCreateInput): Promise<EventRow> {
  const { rows } = await query<EventRow>(
    `INSERT INTO events (
       title, description, location, starts_at, ends_at, community, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${EVENT_COLUMNS}`,
    [
      input.title,
      input.description ?? null,
      input.location ?? null,
      input.starts_at,
      input.ends_at ?? null,
      input.community,
      input.created_by,
    ],
  )

  return rows[0]
}

/**
 * Owner-scoped update. An admin flow must perform its community/superadmin
 * authorization in the server layer before using an elevated repository method.
 */
export async function updateEvent(
  id: string,
  createdBy: string,
  input: EventUpdateInput,
): Promise<EventRow | null> {
  const params: unknown[] = []
  const sets: string[] = []

  if (input.title !== undefined) sets.push(`title = ${addParam(params, input.title)}`)
  if (input.description !== undefined) {
    sets.push(`description = ${addParam(params, input.description)}`)
  }
  if (input.location !== undefined) sets.push(`location = ${addParam(params, input.location)}`)
  if (input.starts_at !== undefined) sets.push(`starts_at = ${addParam(params, input.starts_at)}`)
  if (input.ends_at !== undefined) sets.push(`ends_at = ${addParam(params, input.ends_at)}`)
  if (input.community !== undefined) sets.push(`community = ${addParam(params, input.community)}`)

  const idParam = addParam(params, id)
  const ownerParam = addParam(params, createdBy)

  if (sets.length === 0) {
    const { rows } = await query<EventRow>(
      `SELECT ${EVENT_COLUMNS}
         FROM events
        WHERE id = ${idParam} AND created_by = ${ownerParam}
        LIMIT 1`,
      params,
    )

    return firstOrNull(rows)
  }

  const { rows } = await query<EventRow>(
    `UPDATE events
        SET ${sets.join(', ')}
      WHERE id = ${idParam} AND created_by = ${ownerParam}
      RETURNING ${EVENT_COLUMNS}`,
    params,
  )

  return firstOrNull(rows)
}

export async function deleteEvent(id: string, createdBy: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM events WHERE id = $1 AND created_by = $2',
    [id, createdBy],
  )

  return (rowCount ?? 0) > 0
}
