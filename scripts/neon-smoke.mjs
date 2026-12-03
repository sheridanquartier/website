#!/usr/bin/env node
/**
 * Opt-in end-to-end database smoke test.
 *
 * Run only when explicitly enabled:
 *   NEON_SMOKE_TEST=1 npm run test:neon-db
 *
 * The whole test runs inside one transaction that is always rolled back. Every
 * fixture uses a unique prefix, and no non-test rows are selected, updated or
 * deleted. Connection strings and row data are never printed.
 */

import { randomUUID } from 'node:crypto'
import nextEnv from '@next/env'
import pg from 'pg'

nextEnv.loadEnvConfig(process.cwd())

const { Client } = pg

function redact(value) {
  let text = typeof value === 'string' ? value : String(value ?? '')

  for (const secret of [process.env.DATABASE_URL_UNPOOLED, process.env.DATABASE_URL]) {
    if (secret) {
      text = text.split(secret).join('[redacted]')
    }
  }

  return text.replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, '[redacted]')
}

function log(message) {
  console.log(`[neon-smoke] ${redact(message)}`)
}

function describeError(error) {
  if (typeof error === 'object' && error !== null) {
    const code =
      'code' in error && typeof error.code === 'string' ? `${error.code}: ` : ''
    const message =
      'message' in error && typeof error.message === 'string'
        ? error.message
        : 'Unbekannter Fehler'

    return `${code}${redact(message)}`
  }

  return redact(error)
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

async function main() {
  if (process.env.NEON_SMOKE_TEST !== '1') {
    log('NEON_SMOKE_TEST=1 ist nicht gesetzt; Smoke-Test wird übersprungen.')
    return
  }

  const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED oder DATABASE_URL ist nicht gesetzt.')
  }

  const client = new Client({
    connectionString,
    application_name: 'quartier-neon-smoke',
  })

  const runId = `smoke-${Date.now()}-${randomUUID().slice(0, 8)}`
  const postId = randomUUID()
  const bookingId = randomUUID()
  const cancelledBookingId = randomUUID()
  const resource = `${runId}-raum`
  const ownerSessionId = `${runId}-owner`

  const extendsAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const bookingStart = new Date(Date.now() + 2 * 60 * 60 * 1000)
  const bookingEnd = new Date(bookingStart.getTime() + 60 * 60 * 1000)
  const overlapStart = new Date(bookingStart.getTime() + 15 * 60 * 1000)
  const overlapEnd = new Date(bookingStart.getTime() + 45 * 60 * 1000)

  let transactionOpen = false

  try {
    log('Teste Verbindung und Berechtigungen ...')
    await client.connect()
    await client.query('BEGIN')
    transactionOpen = true

    const connection = await client.query('SELECT 1 AS ok')
    assert(connection.rows.length === 1 && connection.rows[0].ok === 1, 'Verbindung fehlgeschlagen.')

    const privileges = await client.query(`
      SELECT
        EXISTS (
          SELECT 1
            FROM pg_namespace n
            CROSS JOIN LATERAL aclexplode(COALESCE(n.nspacl, acldefault('n', n.nspowner))) acl
           WHERE n.nspname = 'public'
             AND acl.grantee = 0
             AND acl.privilege_type IN ('USAGE', 'CREATE')
        ) AS public_schema_access,
        EXISTS (
          SELECT 1
            FROM pg_class c
            CROSS JOIN LATERAL aclexplode(COALESCE(c.relacl, acldefault('r', c.relowner))) acl
           WHERE c.oid = 'public.posts'::regclass
             AND acl.grantee = 0
             AND acl.privilege_type = 'SELECT'
        ) AS public_posts_select
    `)

    assert(
      privileges.rows[0].public_schema_access === false,
      'PUBLIC hat noch Zugriff auf das public-Schema.',
    )
    assert(
      privileges.rows[0].public_posts_select === false,
      'PUBLIC kann noch public.posts lesen.',
    )

    log('Teste Sicherheitskorrekturen aus Migration 0003 ...')
    const authPrincipalColumns = await client.query(
      `SELECT table_name, column_name, data_type
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND column_name = 'created_by'
          AND table_name = ANY($1::text[])`,
      [['posts', 'trades', 'events', 'blog_posts', 'lend_items', 'room_bookings']],
    )
    assert(
      authPrincipalColumns.rows.length === 6,
      `Auth-Principal-Spalten fehlen (${authPrincipalColumns.rows.length}/6 gefunden).`,
    )
    for (const row of authPrincipalColumns.rows) {
      assert(
        row.data_type === 'text',
        `public.${row.table_name}.created_by ist ${row.data_type}, erwartet text.`,
      )
    }

    const rateLimitColumns = await client.query(
      `SELECT column_name, data_type
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'rate_limit_buckets'`,
    )
    const rateLimitTypes = new Map(
      rateLimitColumns.rows.map((row) => [row.column_name, row.data_type]),
    )
    assert(
      rateLimitTypes.get('key_hash') === 'text',
      'rate_limit_buckets.key_hash fehlt oder ist nicht text.',
    )
    assert(
      rateLimitTypes.get('request_count') === 'integer',
      'rate_limit_buckets.request_count fehlt oder ist nicht integer.',
    )
    assert(
      rateLimitTypes.get('reset_at') === 'timestamp with time zone',
      'rate_limit_buckets.reset_at fehlt oder ist nicht timestamptz.',
    )

    const rateLimitIndex = await client.query(
      `SELECT 1
         FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'rate_limit_buckets'
          AND indexname = 'rate_limit_buckets_reset_at_idx'`,
    )
    assert(rateLimitIndex.rows.length === 1, 'Index rate_limit_buckets_reset_at_idx fehlt.')

    log('Teste posts CREATE/READ/UPDATE/DELETE ...')
    await client.query(
      `INSERT INTO public.posts (
         id, title, description, type, category, community, contact_name,
         contact_info, expires_at, creator_session_id
       )
       VALUES ($1, $2, $3, 'angebot', 'Sonstiges', 'sheridan-junia', $4, $5, $6, $7)`,
      [
        postId,
        `${runId} Post`,
        'Temporärer Smoke-Test-Eintrag.',
        'Smoke Test',
        'smoke@example.invalid',
        extendsAt,
        ownerSessionId,
      ],
    )

    const createdPost = await client.query(
      'SELECT id, title FROM public.posts WHERE id = $1 AND creator_session_id = $2',
      [postId, ownerSessionId],
    )
    assert(createdPost.rows.length === 1, 'Angelegter Post konnte nicht gelesen werden.')

    const updatedTitle = `${runId} Post aktualisiert`
    const updatedPost = await client.query(
      `UPDATE public.posts
          SET title = $1
        WHERE id = $2 AND creator_session_id = $3`,
      [updatedTitle, postId, ownerSessionId],
    )
    assert(updatedPost.rowCount === 1, 'Post konnte nicht aktualisiert werden.')

    const rereadPost = await client.query(
      'SELECT title FROM public.posts WHERE id = $1 AND creator_session_id = $2',
      [postId, ownerSessionId],
    )
    assert(rereadPost.rows[0]?.title === updatedTitle, 'Aktualisierter Post ist nicht korrekt.')

    log('Teste atomaren Raumbuchungs-Konflikt ...')
    await client.query(
      `INSERT INTO public.room_bookings (
         id, community, resource, title, status, starts_at, ends_at
       )
       VALUES ($1, 'sheridan-junia', $2, $3, 'pending', $4, $5)`,
      [bookingId, resource, `${runId} Buchung`, bookingStart, bookingEnd],
    )

    const bookingKey = await client.query(
      'SELECT community_key FROM public.room_bookings WHERE id = $1',
      [bookingId],
    )
    assert(
      bookingKey.rows[0]?.community_key === 'sheridan-junia',
      'Trigger für community_key hat nicht gegriffen.',
    )

    let conflictCode = null
    await client.query('SAVEPOINT smoke_expected_booking_conflict')

    try {
      await client.query(
        `INSERT INTO public.room_bookings (
           community, resource, title, status, starts_at, ends_at
         )
         VALUES ('sheridan-junia', $1, $2, 'confirmed', $3, $4)`,
        [resource, `${runId} Konflikt`, overlapStart, overlapEnd],
      )
    } catch (error) {
      conflictCode = typeof error === 'object' && error !== null ? error.code : null
    }

    assert(
      conflictCode === '23P01',
      `Erwarteter Exclusion-Konflikt blieb aus (code=${conflictCode ?? 'none'}).`,
    )

    await client.query('ROLLBACK TO SAVEPOINT smoke_expected_booking_conflict')
    await client.query('RELEASE SAVEPOINT smoke_expected_booking_conflict')

    log('Teste, dass stornierte Buchungen den Zeitraum freigeben ...')
    const cancelled = await client.query(
      `UPDATE public.room_bookings
          SET status = 'cancelled'
        WHERE id = $1`,
      [bookingId],
    )
    assert(cancelled.rowCount === 1, 'Buchung konnte nicht storniert werden.')

    await client.query(
      `INSERT INTO public.room_bookings (
         id, community, resource, title, status, starts_at, ends_at
       )
       VALUES ($1, 'sheridan-junia', $2, $3, 'confirmed', $4, $5)`,
      [cancelledBookingId, resource, `${runId} Ersatzbuchung`, overlapStart, overlapEnd],
    )

    const overlappingCount = await client.query(
      `SELECT COUNT(*)::int AS count
         FROM public.room_bookings
        WHERE resource_key = lower(btrim($1))
          AND status <> 'cancelled'
          AND tstzrange(starts_at, ends_at, '[)') && tstzrange($2, $3, '[)')`,
      [resource, overlapStart, overlapEnd],
    )
    assert(
      overlappingCount.rows[0]?.count === 1,
      'Stornierte Buchung blockiert den Zeitraum weiterhin.',
    )

    log('Räume Testdaten auf ...')
    const deletedPost = await client.query(
      'DELETE FROM public.posts WHERE id = $1 AND creator_session_id = $2',
      [postId, ownerSessionId],
    )
    assert(deletedPost.rowCount === 1, 'Test-Post konnte nicht gelöscht werden.')

    const deletedBookings = await client.query(
      'DELETE FROM public.room_bookings WHERE resource_key = lower(btrim($1))',
      [resource],
    )
    assert(deletedBookings.rowCount === 2, 'Test-Buchungen konnten nicht vollständig gelöscht werden.')

    const remainingPost = await client.query(
      'SELECT 1 FROM public.posts WHERE id = $1',
      [postId],
    )
    assert(remainingPost.rows.length === 0, 'Test-Post ist nach dem Löschen noch vorhanden.')

    // The final rollback is a second safety net: no fixture can survive even if
    // a cleanup statement above was skipped after an unexpected failure.
    await client.query('ROLLBACK')
    transactionOpen = false

    log('Smoke-Test erfolgreich.')
  } finally {
    if (transactionOpen) {
      try {
        await client.query('ROLLBACK')
      } catch {
        // Ignore rollback errors; the connection is closed below.
      }
    }

    try {
      await client.end()
    } catch {
      // Ignore shutdown errors; they contain no actionable information here.
    }
  }
}

main().catch((error) => {
  console.error(`[neon-smoke] Fehler: ${describeError(error)}`)
  process.exitCode = 1
})
