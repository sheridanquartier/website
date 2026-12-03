import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type ErrorHandler = (error: unknown) => void

interface MockPoolInstance {
  options: unknown
  query: ReturnType<typeof vi.fn>
  connect: ReturnType<typeof vi.fn>
  on: ReturnType<typeof vi.fn>
  errorHandlers: ErrorHandler[]
}

const mocks = vi.hoisted(() => {
  const instances: MockPoolInstance[] = []

  const attachDatabasePool = vi.fn()

  const poolConstructor = vi.fn()

  function reset() {
    instances.length = 0
    attachDatabasePool.mockReset()
    poolConstructor.mockReset()
    poolConstructor.mockImplementation((options: unknown) => {
      const instance: MockPoolInstance = {
        options,
        query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
        connect: vi.fn(),
        on: vi.fn(),
        errorHandlers: [],
      }

      instance.on.mockImplementation((event: string, handler: ErrorHandler) => {
        if (event === 'error') {
          instance.errorHandlers.push(handler)
        }
        return instance
      })

      instances.push(instance)
      return instance
    })
  }

  reset()

  return { instances, attachDatabasePool, poolConstructor, reset }
})

vi.mock('pg', () => ({
  Pool: class MockPool {
    constructor(options: unknown) {
      return mocks.poolConstructor(options) as object
    }
  },
}))

vi.mock('@vercel/functions', () => ({
  attachDatabasePool: mocks.attachDatabasePool,
}))

const ORIGINAL_DATABASE_URL = process.env.DATABASE_URL

function setDatabaseUrl() {
  process.env.DATABASE_URL = 'postgres://app:super-secret@db.example.test/quartier'
}

function clearDatabaseUrl() {
  delete process.env.DATABASE_URL
}

function clearGlobalPool() {
  delete (globalThis as typeof globalThis & { __quartierDbPool?: unknown })
    .__quartierDbPool
}

async function importPool() {
  return import('@/lib/db/pool')
}

describe('lazy database pool', () => {
  beforeEach(() => {
    vi.resetModules()
    clearDatabaseUrl()
    clearGlobalPool()
    mocks.reset()
  })

  afterEach(() => {
    clearGlobalPool()

    if (ORIGINAL_DATABASE_URL === undefined) {
      clearDatabaseUrl()
    } else {
      process.env.DATABASE_URL = ORIGINAL_DATABASE_URL
    }
  })

  it('imports without DATABASE_URL and without constructing a pool', async () => {
    await expect(importPool()).resolves.toBeDefined()

    expect(mocks.poolConstructor).not.toHaveBeenCalled()
    expect(mocks.attachDatabasePool).not.toHaveBeenCalled()
  })

  it('does not construct a pool at import time even when DATABASE_URL is set', async () => {
    setDatabaseUrl()

    await expect(importPool()).resolves.toBeDefined()

    expect(mocks.poolConstructor).not.toHaveBeenCalled()
    expect(mocks.attachDatabasePool).not.toHaveBeenCalled()
  })

  it('fails closed on the first query when DATABASE_URL is missing', async () => {
    const { query } = await importPool()

    await expect(query('SELECT 1')).rejects.toThrow(
      'DATABASE_URL ist nicht konfiguriert.',
    )

    expect(mocks.poolConstructor).not.toHaveBeenCalled()
    expect(mocks.attachDatabasePool).not.toHaveBeenCalled()
  })

  it('fails closed on the first transaction when DATABASE_URL is missing', async () => {
    const { withTransaction } = await importPool()

    await expect(
      withTransaction(async () => 'unreachable'),
    ).rejects.toThrow('DATABASE_URL ist nicht konfiguriert.')

    expect(mocks.poolConstructor).not.toHaveBeenCalled()
    expect(mocks.attachDatabasePool).not.toHaveBeenCalled()
  })

  it('constructs and attaches exactly one pool when withTransaction is the first operation', async () => {
    setDatabaseUrl()
    const { withTransaction } = await importPool()

    expect(mocks.poolConstructor).not.toHaveBeenCalled()
    expect(mocks.attachDatabasePool).not.toHaveBeenCalled()

    const client = {
      query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
      release: vi.fn(),
    }

    const createPool = mocks.poolConstructor.getMockImplementation()
    if (!createPool) {
      throw new Error('pool constructor mock is not configured')
    }

    mocks.poolConstructor.mockImplementation((options: unknown) => {
      const instance = createPool(options) as MockPoolInstance
      instance.connect.mockResolvedValue(client)
      return instance
    })

    const callback = vi.fn().mockResolvedValue('result')
    const result = await withTransaction(callback)

    expect(result).toBe('result')
    expect(mocks.poolConstructor).toHaveBeenCalledTimes(1)
    expect(mocks.attachDatabasePool).toHaveBeenCalledTimes(1)
    expect(mocks.instances).toHaveLength(1)

    const [pool] = mocks.instances
    expect(mocks.attachDatabasePool).toHaveBeenCalledWith(pool)
    expect(pool.connect).toHaveBeenCalledTimes(1)
    expect(client.query.mock.calls.map((call) => call[0])).toEqual([
      'BEGIN',
      'COMMIT',
    ])
    expect(callback).toHaveBeenCalledWith(client)
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback.mock.invocationCallOrder[0]).toBeGreaterThan(
      client.query.mock.invocationCallOrder[0],
    )
    expect(callback.mock.invocationCallOrder[0]).toBeLessThan(
      client.query.mock.invocationCallOrder[1],
    )
    expect(client.release).toHaveBeenCalledTimes(1)
  })

  it('constructs and attaches exactly one pool on the first query', async () => {
    setDatabaseUrl()
    const { query } = await importPool()

    await query('SELECT 1')
    await query('SELECT 2')

    expect(mocks.poolConstructor).toHaveBeenCalledTimes(1)
    expect(mocks.attachDatabasePool).toHaveBeenCalledTimes(1)
    expect(mocks.instances).toHaveLength(1)

    const [pool] = mocks.instances
    expect(pool.options).toEqual({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: false,
      application_name: 'quartier-app',
    })
    expect(mocks.attachDatabasePool).toHaveBeenCalledWith(pool)
    expect(pool.query).toHaveBeenCalledTimes(2)
  })

  it('reuses a pool already stored on globalThis across hot reloads', async () => {
    setDatabaseUrl()

    const globalPool = {
      query: vi.fn().mockResolvedValue({ rows: [{ ok: true }], rowCount: 1 }),
      connect: vi.fn(),
      on: vi.fn(),
    }

    ;(
      globalThis as typeof globalThis & { __quartierDbPool?: unknown }
    ).__quartierDbPool = globalPool

    const { query } = await importPool()
    const result = await query('SELECT 1')

    expect(result.rows).toEqual([{ ok: true }])
    expect(globalPool.query).toHaveBeenCalledWith('SELECT 1', [])
    expect(mocks.poolConstructor).not.toHaveBeenCalled()
    expect(mocks.attachDatabasePool).not.toHaveBeenCalled()
  })

  it('logs only a stable error code without connection details', async () => {
    setDatabaseUrl()
    const { query } = await importPool()
    await query('SELECT 1')

    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const [handler] = mocks.instances[0].errorHandlers

    handler({
      code: 'ECONNRESET',
      message: 'password=super-secret host=db.example.test',
    })

    expect(consoleError).toHaveBeenCalledWith(
      '[db] Unerwarteter Poolfehler (ECONNRESET).',
    )
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain('super-secret')
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain('db.example.test')

    consoleError.mockRestore()
  })

  it('falls back to an unknown error code without leaking the error message', async () => {
    setDatabaseUrl()
    const { query } = await importPool()
    await query('SELECT 1')

    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const [handler] = mocks.instances[0].errorHandlers

    handler(new Error('password=super-secret host=db.example.test'))

    expect(consoleError).toHaveBeenCalledWith(
      '[db] Unerwarteter Poolfehler (unknown).',
    )
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain('super-secret')

    consoleError.mockRestore()
  })

  it('wraps a callback in BEGIN/COMMIT on one released client', async () => {
    setDatabaseUrl()
    const { query, withTransaction } = await importPool()
    await query('SELECT 1')

    const client = {
      query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
      release: vi.fn(),
    }
    mocks.instances[0].connect.mockResolvedValue(client)

    const callback = vi.fn().mockResolvedValue('result')
    const result = await withTransaction(callback)

    expect(result).toBe('result')
    expect(mocks.instances[0].connect).toHaveBeenCalledTimes(1)
    expect(client.query.mock.calls.map((call) => call[0])).toEqual([
      'BEGIN',
      'COMMIT',
    ])
    expect(callback).toHaveBeenCalledWith(client)
    expect(client.release).toHaveBeenCalledTimes(1)
  })

  it('rolls back and rethrows, releasing the client on transaction failure', async () => {
    setDatabaseUrl()
    const { query, withTransaction } = await importPool()
    await query('SELECT 1')

    const client = {
      query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
      release: vi.fn(),
    }
    mocks.instances[0].connect.mockResolvedValue(client)

    await expect(
      withTransaction(async () => {
        throw new Error('callback failed')
      }),
    ).rejects.toThrow('callback failed')

    expect(client.query.mock.calls.map((call) => call[0])).toEqual([
      'BEGIN',
      'ROLLBACK',
    ])
    expect(client.release).toHaveBeenCalledTimes(1)
  })
})
