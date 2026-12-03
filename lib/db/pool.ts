import { attachDatabasePool } from '@vercel/functions'
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg'
import { assertServerOnly } from '@/lib/security/serverOnly'

assertServerOnly('lib/db/pool')

/**
 * Server-only PostgreSQL pool.
 *
 * The application uses the pooled Neon connection string (`DATABASE_URL`).
 * Migrations use `DATABASE_URL_UNPOOLED` in scripts and never import this
 * module. Connection strings must never be logged or copied into errors.
 */

const globalForDb = globalThis as typeof globalThis & {
  __quartierDbPool?: Pool
}

/**
 * Resolve the shared pool, constructing and attaching it only on the first
 * actual database operation. Importing this module must never require
 * `DATABASE_URL` or open a connection, so server routes can be collected during
 * builds without runtime secrets.
 */
function getPool(): Pool {
  const existingPool = globalForDb.__quartierDbPool
  if (existingPool) {
    return existingPool
  }

  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error('DATABASE_URL ist nicht konfiguriert.')
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    allowExitOnIdle: false,
    application_name: 'quartier-app',
  })

  // Keep a stable singleton across development hot reloads.
  globalForDb.__quartierDbPool = pool

  // Log only a stable error code. PostgreSQL errors can contain host, database
  // or credential-adjacent context that must not reach application logs.
  pool.on('error', (error) => {
    const code =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      typeof (error as { code?: unknown }).code === 'string'
        ? (error as { code: string }).code
        : 'unknown'

    console.error(`[db] Unerwarteter Poolfehler (${code}).`)
  })

  attachDatabasePool(pool)

  return pool
}

/**
 * Run a parameterized query against the pooled server connection.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params)
}

/**
 * Run a callback inside a single database transaction. The client is always
 * released; a failed callback rolls back before the error is re-thrown.
 */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect()

  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      // Preserve the original error; the connection is still released below.
    }
    throw error
  } finally {
    client.release()
  }
}
