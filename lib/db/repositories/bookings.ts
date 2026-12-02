import { query } from '@/lib/db/pool'
import type {
  BookingStatus,
  Community,
  RoomBookingCreateInput,
  RoomBookingRow,
  TimestampInput,
} from '@/lib/db/types'
import {
  addParam,
  firstOrNull,
  isPgErrorWithCode,
  resolvePagination,
  type PaginationInput,
} from './shared'

const BOOKING_COLUMNS = [
  'id',
  'community',
  'community_key',
  'resource',
  'resource_key',
  'title',
  'contact_name',
  'contact_info',
  'status',
  'starts_at',
  'ends_at',
  'created_by',
  'created_at',
  'updated_at',
].join(', ')

/**
 * Typed, detail-free conflict for the application layer. PostgreSQL constraint
 * names, table names and SQL details are deliberately not exposed.
 */
export class BookingConflictError extends Error {
  readonly code = 'BOOKING_CONFLICT' as const

  constructor() {
    super('Für diese Ressource besteht im gewählten Zeitraum bereits eine Buchung.')
    this.name = 'BookingConflictError'
  }
}

export class BookingInputError extends Error {
  readonly code = 'BOOKING_INPUT_INVALID' as const

  constructor(message = 'Die Buchungsdaten sind ungültig.') {
    super(message)
    this.name = 'BookingInputError'
  }
}

export type BookingListOptions = PaginationInput & {
  community?: Community
  resource?: string
  status?: BookingStatus
  /** Return bookings that overlap this interval. Both bounds are optional. */
  from?: TimestampInput
  to?: TimestampInput
}

function toValidDate(value: TimestampInput, field: string): Date {
  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) {
    throw new BookingInputError(`${field} ist ungültig.`)
  }

  return date
}

export async function listBookings(options: BookingListOptions = {}): Promise<RoomBookingRow[]> {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  if (options.resource !== undefined) {
    conditions.push(`resource_key = lower(btrim(${addParam(params, options.resource)}))`)
  }

  if (options.status) {
    conditions.push(`status = ${addParam(params, options.status)}`)
  }

  if (options.from) {
    conditions.push(`ends_at > ${addParam(params, options.from)}`)
  }

  if (options.to) {
    conditions.push(`starts_at < ${addParam(params, options.to)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query<RoomBookingRow>(
    `SELECT ${BOOKING_COLUMNS}
       FROM room_bookings
       ${where}
      ORDER BY starts_at ASC, id ASC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function getBookingById(id: string): Promise<RoomBookingRow | null> {
  const { rows } = await query<RoomBookingRow>(
    `SELECT ${BOOKING_COLUMNS} FROM room_bookings WHERE id = $1 LIMIT 1`,
    [id],
  )

  return firstOrNull(rows)
}

/**
 * Atomic booking insert. A PostgreSQL exclusion constraint (not a read-then-
 * write check) prevents overlapping bookings for the same community/resource.
 * Cancelled bookings are outside the constraint, so they never block a slot.
 * The trigger-maintained `community_key` column is deliberately not written by
 * the application.
 */
export async function createBooking(input: RoomBookingCreateInput): Promise<RoomBookingRow> {
  const resource = input.resource.trim()

  if (!resource) {
    throw new BookingInputError('Ressource ist erforderlich.')
  }

  const startsAt = toValidDate(input.starts_at, 'Startzeit')
  const endsAt = toValidDate(input.ends_at, 'Endzeit')

  if (endsAt.getTime() <= startsAt.getTime()) {
    throw new BookingInputError('Die Endzeit muss nach der Startzeit liegen.')
  }

  try {
    const { rows } = await query<RoomBookingRow>(
      `INSERT INTO room_bookings (
         community, resource, title, contact_name, contact_info, status,
         starts_at, ends_at, created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING ${BOOKING_COLUMNS}`,
      [
        input.community,
        resource,
        input.title ?? null,
        input.contact_name ?? null,
        input.contact_info ?? null,
        input.status ?? 'pending',
        startsAt,
        endsAt,
        input.created_by ?? null,
      ],
    )

    return rows[0]
  } catch (error) {
    if (isPgErrorWithCode(error, '23P01')) {
      throw new BookingConflictError()
    }

    if (isPgErrorWithCode(error, '23514') || isPgErrorWithCode(error, '22P02')) {
      throw new BookingInputError()
    }

    throw error
  }
}

/**
 * Owner-scoped cancellation. Cancelling frees the interval immediately because
 * the exclusion constraint excludes `cancelled` rows.
 */
export async function cancelBooking(
  id: string,
  createdBy: string,
): Promise<RoomBookingRow | null> {
  const { rows } = await query<RoomBookingRow>(
    `UPDATE room_bookings
        SET status = 'cancelled'
      WHERE id = $1 AND created_by = $2 AND status <> 'cancelled'
      RETURNING ${BOOKING_COLUMNS}`,
    [id, createdBy],
  )

  return firstOrNull(rows)
}

/**
 * Cancellation after an explicit server-side admin authorization check. This
 * method deliberately has no owner filter, so it must not be called from a
 * resident-facing route.
 */
export async function cancelBookingAsAdmin(id: string): Promise<RoomBookingRow | null> {
  const { rows } = await query<RoomBookingRow>(
    `UPDATE room_bookings
        SET status = 'cancelled'
      WHERE id = $1 AND status <> 'cancelled'
      RETURNING ${BOOKING_COLUMNS}`,
    [id],
  )

  return firstOrNull(rows)
}
