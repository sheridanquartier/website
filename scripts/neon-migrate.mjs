#!/usr/bin/env node
/**
 * Apply versioned SQL migrations to the direct Neon connection.
 *
 * Safety properties:
 *   - uses DATABASE_URL_UNPOOLED (never the pooled application URL)
 *   - one advisory lock for the whole run
 *   - one transaction per migration
 *   - stores filename + SHA-256 checksum in schema_migrations
 *   - refuses to run when an already-applied file changed
 *   - redacts connection strings from all output
 */

import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import nextEnv from '@next/env'
import pg from 'pg'

nextEnv.loadEnvConfig(process.cwd())

const { Client } = pg

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'migrations',
)
const ADVISORY_LOCK_KEY = 728410562
const MIGRATION_FILE_PATTERN = /^\d+.*\.sql$/i

function redact(value) {
  let text = typeof value === 'string' ? value : String(value ?? '')
  const connectionString = process.env.DATABASE_URL_UNPOOLED

  if (connectionString) {
    text = text.split(connectionString).join('[redacted]')
  }

  return text.replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, '[redacted]')
}

function log(message) {
  console.log(`[neon-migrate] ${redact(message)}`)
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

async function loadMigrationFiles() {
  const entries = await readdir(MIGRATIONS_DIR, { withFileTypes: true })

  return entries
    .filter((entry) => entry.isFile() && MIGRATION_FILE_PATTERN.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en'))
}

async function main() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED

  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED ist nicht gesetzt.')
  }

  const files = await loadMigrationFiles()
  if (files.length === 0) {
    log('Keine Migrationsdateien gefunden.')
    return
  }

  const client = new Client({
    connectionString,
    application_name: 'quartier-neon-migrate',
  })

  let lockAcquired = false

  try {
    await client.connect()

    await client.query('SELECT pg_advisory_lock($1::bigint)', [ADVISORY_LOCK_KEY])
    lockAcquired = true

    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        version TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)

    const appliedResult = await client.query(
      'SELECT version, checksum FROM public.schema_migrations',
    )
    const applied = new Map(
      appliedResult.rows.map((row) => [String(row.version), String(row.checksum)]),
    )

    const migrations = []
    for (const version of files) {
      const sql = await readFile(path.join(MIGRATIONS_DIR, version), 'utf8')
      const checksum = createHash('sha256').update(sql, 'utf8').digest('hex')
      migrations.push({ version, sql, checksum })
    }

    for (const migration of migrations) {
      const previousChecksum = applied.get(migration.version)

      if (previousChecksum && previousChecksum !== migration.checksum) {
        throw new Error(
          `Prüfsumme der bereits angewendeten Migration ${migration.version} hat sich geändert.`,
        )
      }
    }

    let appliedCount = 0

    for (const migration of migrations) {
      if (applied.has(migration.version)) {
        log(`Überspringe bereits angewendete Migration: ${migration.version}`)
        continue
      }

      log(`Wende Migration an: ${migration.version}`)
      await client.query('BEGIN')

      try {
        await client.query(migration.sql)
        await client.query(
          'INSERT INTO public.schema_migrations (version, checksum) VALUES ($1, $2)',
          [migration.version, migration.checksum],
        )
        await client.query('COMMIT')
        appliedCount += 1
      } catch (error) {
        try {
          await client.query('ROLLBACK')
        } catch {
          // Keep the original migration error.
        }
        throw new Error(
          `Migration ${migration.version} fehlgeschlagen: ${describeError(error)}`,
        )
      }
    }

    if (appliedCount === 0) {
      log('Keine ausstehenden Migrationen.')
    } else {
      log(`${appliedCount} Migration(en) erfolgreich angewendet.`)
    }
  } finally {
    if (lockAcquired) {
      try {
        await client.query('SELECT pg_advisory_unlock($1::bigint)', [ADVISORY_LOCK_KEY])
      } catch {
        // The lock is released automatically when the connection closes.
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
  console.error(`[neon-migrate] Fehler: ${describeError(error)}`)
  process.exitCode = 1
})
