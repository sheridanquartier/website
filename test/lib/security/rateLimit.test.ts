import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
}))

vi.mock('@/lib/db/pool', () => ({
  query: mocks.query,
}))

import {
  consumeRateLimit,
  getClientIp,
  resetRateLimit,
} from '@/lib/security/rateLimit'

const RATE_LIMIT_ROW = {
  request_count: 1,
  reset_at: new Date('2026-04-09T10:01:00.000Z'),
  retry_after_seconds: 60,
}

const originalEnv = {
  VERCEL: process.env.VERCEL,
  NODE_ENV: process.env.NODE_ENV,
  TRUST_PROXY: process.env.TRUST_PROXY,
}

function setEnv(name: 'VERCEL' | 'NODE_ENV' | 'TRUST_PROXY', value: string | undefined) {
  const env = process.env as Record<string, string | undefined>

  if (value === undefined) {
    delete env[name]
  } else {
    env[name] = value
  }
}

function restoreEnv() {
  setEnv('VERCEL', originalEnv.VERCEL)
  setEnv('NODE_ENV', originalEnv.NODE_ENV)
  setEnv('TRUST_PROXY', originalEnv.TRUST_PROXY)
}

function consumeQueryCalls() {
  return mocks.query.mock.calls.filter((call) =>
    String(call[0]).toLowerCase().includes('insert into public.rate_limit_buckets'),
  ) as Array<[string, unknown[]]>
}

function cleanupQueryCalls() {
  return mocks.query.mock.calls.filter((call) => {
    const sql = String(call[0]).toLowerCase()
    return sql.includes('delete from public.rate_limit_buckets') && sql.includes('limit 100')
  }) as Array<[string, unknown[]]>
}

function queueConsumeRows(...rows: Array<Record<string, unknown>>) {
  const queue = [...rows]

  mocks.query.mockImplementation(async (sql: string) => {
    if (String(sql).toLowerCase().includes('insert into public.rate_limit_buckets')) {
      const row = queue.shift()
      if (!row) {
        throw new Error('No queued rate-limit row.')
      }

      return { rows: [row], rowCount: 1 }
    }

    return { rows: [], rowCount: 0 }
  })
}

describe('getClientIp trusted boundary', () => {
  beforeEach(() => {
    setEnv('VERCEL', undefined)
    setEnv('NODE_ENV', 'test')
    setEnv('TRUST_PROXY', undefined)
  })

  afterEach(() => {
    restoreEnv()
  })

  it('prefers x-vercel-forwarded-for and parses only the first value', () => {
    setEnv('VERCEL', '1')
    const headers = new Headers({
      'x-vercel-forwarded-for': ' 198.51.100.9, 10.0.0.1 ',
      'x-forwarded-for': '203.0.113.7',
      'x-real-ip': '192.0.2.1',
    })

    expect(getClientIp(headers)).toBe('198.51.100.9')
  })

  it('falls back to the overwritten x-forwarded-for on Vercel', () => {
    setEnv('VERCEL', '1')

    expect(
      getClientIp(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' })),
    ).toBe('203.0.113.7')
  })

  it('collapses spoofed or invalid Vercel headers to unknown', () => {
    setEnv('VERCEL', '1')

    expect(
      getClientIp(new Headers({ 'x-forwarded-for': '<script>alert(1)</script>' })),
    ).toBe('unknown')
    expect(
      getClientIp(new Headers({ 'x-vercel-forwarded-for': '<script>alert(1)</script>' })),
    ).toBe('unknown')
    expect(
      getClientIp(
        new Headers({
          'x-vercel-forwarded-for': 'not-an-ip',
          'x-forwarded-for': '203.0.113.8',
        }),
      ),
    ).toBe('203.0.113.8')
    // x-real-ip is not part of the trusted Vercel boundary.
    expect(getClientIp(new Headers({ 'x-real-ip': '203.0.113.9' }))).toBe('unknown')
  })

  it('normalizes valid IPv4 and IPv6 values outside Vercel', () => {
    expect(
      getClientIp(new Headers({ 'x-forwarded-for': ' 203.0.113.7 , 10.0.0.1' })),
    ).toBe('203.0.113.7')
    expect(
      getClientIp(new Headers({ 'x-forwarded-for': '2001:DB8::1, 10.0.0.1' })),
    ).toBe('2001:db8::1')
    expect(getClientIp(new Headers({ 'x-real-ip': '[2001:db8::2]' }))).toBe(
      '2001:db8::2',
    )
  })

  it('accepts x-real-ip only when x-forwarded-for is absent', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.9' }))).toBe(
      '198.51.100.9',
    )
    expect(
      getClientIp(
        new Headers({ 'x-forwarded-for': 'garbage', 'x-real-ip': '198.51.100.9' }),
      ),
    ).toBe('unknown')
  })

  it('fails closed for self-hosted production unless TRUST_PROXY is explicit', () => {
    setEnv('NODE_ENV', 'production')
    const headers = new Headers({ 'x-forwarded-for': '203.0.113.7' })

    expect(getClientIp(headers)).toBe('unknown')

    setEnv('TRUST_PROXY', 'true')
    expect(getClientIp(headers)).toBe('203.0.113.7')
  })
})

describe('durable rate limit helper', () => {
  beforeEach(() => {
    mocks.query.mockReset()
    mocks.query.mockResolvedValue({ rows: [RATE_LIMIT_ROW], rowCount: 1 })
  })

  it('consumes with one parameterized atomic UPSERT and a bounded cleanup', async () => {
    const result = await consumeRateLimit('internal-login:203.0.113.7', {
      windowMs: 60_000,
      max: 2,
    })

    expect(result).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 60,
    })

    const consumeCalls = consumeQueryCalls()
    const cleanupCalls = cleanupQueryCalls()

    expect(consumeCalls).toHaveLength(1)
    expect(cleanupCalls).toHaveLength(1)
    expect(mocks.query).toHaveBeenCalledTimes(2)

    const [consumeSql, consumeParams] = consumeCalls[0]
    const normalized = consumeSql.toLowerCase()

    expect(normalized).toContain('insert into public.rate_limit_buckets')
    expect(normalized).toContain('on conflict (key_hash) do update')
    expect(normalized).toContain('request_count + 1')
    // Expired windows must start fresh instead of incrementing forever.
    expect(normalized).toContain('when bucket.reset_at <= now() then 1')
    expect(normalized).toContain('when bucket.reset_at <= now()')
    expect(normalized).toContain('greatest(ceil(extract(epoch from (reset_at - now())))')
    expect(normalized).not.toContain('begin')
    expect(consumeParams).toHaveLength(2)
    expect(consumeParams[1]).toBe(60_000)

    const [cleanupSql, cleanupParams] = cleanupCalls[0]
    const normalizedCleanup = cleanupSql.toLowerCase()

    expect(normalizedCleanup).toContain('delete from public.rate_limit_buckets')
    expect(normalizedCleanup).toContain('reset_at < now()')
    expect(normalizedCleanup).not.toContain("interval '1 day'")
    expect(normalizedCleanup).toContain('key_hash <> $1')
    expect(normalizedCleanup).toContain('limit 100')
    expect(normalizedCleanup).toContain('for update skip locked')
    expect(cleanupParams).toEqual([consumeParams[0]])
  })

  it('hashes with the stable internal prefix before sending to the database', async () => {
    const key = 'admin-login:203.0.113.7:alice'
    await consumeRateLimit(key, { windowMs: 60_000, max: 5 })

    const [, params] = consumeQueryCalls()[0]
    const expected = createHash('sha256')
      .update(`quartier-rate-limit:v1:${key}`, 'utf8')
      .digest('hex')

    expect(String(params[0])).toBe(expected)
    expect(String(params[0])).not.toContain('alice')
  })

  it('never sends the raw identity to the database', async () => {
    const key = 'admin-login:203.0.113.7:alice'
    await consumeRateLimit(key, { windowMs: 60_000, max: 5 })

    const [, params] = consumeQueryCalls()[0]
    const hash = String(params[0])

    expect(hash).toMatch(/^[a-f0-9]{64}$/)
    expect(hash).not.toBe(key)
    expect(hash).not.toContain('203.0.113.7')
    expect(hash).not.toContain('alice')
  })

  it('uses the same hash for the same identity and a different hash for another', async () => {
    await consumeRateLimit('same-identity', { windowMs: 60_000, max: 5 })
    await consumeRateLimit('same-identity', { windowMs: 60_000, max: 5 })
    await consumeRateLimit('other-identity', { windowMs: 60_000, max: 5 })

    const consumeCalls = consumeQueryCalls()
    const firstHash = consumeCalls[0][1][0]
    const secondHash = consumeCalls[1][1][0]
    const thirdHash = consumeCalls[2][1][0]

    expect(firstHash).toBe(secondHash)
    expect(thirdHash).not.toBe(firstHash)
  })

  it('allows exactly the configured maximum and rejects the next attempt', async () => {
    queueConsumeRows(
      { ...RATE_LIMIT_ROW, request_count: 1 },
      { ...RATE_LIMIT_ROW, request_count: 2 },
      { ...RATE_LIMIT_ROW, request_count: 3 },
    )

    const first = await consumeRateLimit('limit-key', { windowMs: 60_000, max: 2 })
    const second = await consumeRateLimit('limit-key', { windowMs: 60_000, max: 2 })
    const third = await consumeRateLimit('limit-key', { windowMs: 60_000, max: 2 })

    expect(first).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 60 })
    expect(second).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 60 })
    expect(third).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 60 })
  })

  it('fails closed when the database query fails', async () => {
    mocks.query.mockRejectedValueOnce(new Error('database unavailable'))

    await expect(
      consumeRateLimit('db-failure', { windowMs: 60_000, max: 5 }),
    ).rejects.toThrow('database unavailable')
    expect(cleanupQueryCalls()).toHaveLength(0)
  })

  it('fails closed when the atomic query returns no row', async () => {
    mocks.query.mockResolvedValueOnce({ rows: [], rowCount: 0 })

    await expect(
      consumeRateLimit('missing-row', { windowMs: 60_000, max: 5 }),
    ).rejects.toThrow('Rate-limit consumption returned no row.')
    expect(cleanupQueryCalls()).toHaveLength(0)
  })

  it('does not fail a successful consume when opportunistic cleanup fails', async () => {
    mocks.query
      .mockResolvedValueOnce({ rows: [RATE_LIMIT_ROW], rowCount: 1 })
      .mockRejectedValueOnce(new Error('cleanup failed'))

    await expect(
      consumeRateLimit('cleanup-failure', { windowMs: 60_000, max: 5 }),
    ).resolves.toEqual({
      allowed: true,
      remaining: 4,
      retryAfterSeconds: 60,
    })
  })

  it('rejects invalid options instead of silently disabling the limiter', async () => {
    await expect(
      consumeRateLimit('invalid-window', { windowMs: 0, max: 5 }),
    ).rejects.toThrow('Rate-limit window is invalid.')

    await expect(
      consumeRateLimit('', { windowMs: 60_000, max: 5 }),
    ).rejects.toThrow('Rate-limit key is required.')
  })

  it('resets a bucket with a parameterized delete and a hashed key', async () => {
    mocks.query.mockResolvedValueOnce({ rows: [], rowCount: 1 })

    await resetRateLimit('admin-login:203.0.113.7:alice')

    expect(mocks.query).toHaveBeenCalledTimes(1)
    const [sql, params] = mocks.query.mock.calls[0] as [string, unknown[]]

    expect(sql).toBe('DELETE FROM public.rate_limit_buckets WHERE key_hash = $1')
    expect(String(params[0])).toMatch(/^[a-f0-9]{64}$/)
    expect(String(params[0])).not.toContain('alice')
  })
})

describe('security migration 0003', () => {
  const migration = readFileSync(
    resolve(process.cwd(), 'migrations/0003_security_corrections.sql'),
    'utf8',
  )
  const normalized = migration.toLowerCase()

  it('creates the durable bucket table with a hashed key and cleanup index', () => {
    expect(normalized).toContain('create table if not exists public.rate_limit_buckets')
    expect(normalized).toContain('key_hash text primary key')
    expect(normalized).toContain('request_count integer not null')
    expect(normalized).toContain('reset_at timestamptz not null')
    expect(normalized).toContain('rate_limit_buckets_reset_at_idx')
    expect(normalized).toContain('on public.rate_limit_buckets (reset_at)')
  })

  it('converts auth-principal columns to TEXT without touching content ids', () => {
    expect(normalized).toContain("'posts', 'created_by'")
    expect(normalized).toContain("'trades', 'created_by'")
    expect(normalized).toContain("'events', 'created_by'")
    expect(normalized).toContain("'blog_posts', 'created_by'")
    expect(normalized).toContain("'lend_items', 'created_by'")
    expect(normalized).toContain("'room_bookings', 'created_by'")
    expect(normalized).toContain('type text using %i::text')
    expect(normalized).not.toMatch(/alter column creator_session_id/)
    expect(normalized).not.toMatch(/alter column id type/)
  })

  it('does not drop tables or delete application data', () => {
    expect(normalized).not.toMatch(/\bdrop table\b/)
    expect(normalized).not.toMatch(/\bdelete from public\.(posts|trades|events|blog_posts|lend_items|room_bookings|user_profiles)\b/)
    expect(normalized).not.toMatch(/\btruncate\b/)
  })
})
