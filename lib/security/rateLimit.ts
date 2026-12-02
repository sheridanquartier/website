import { createHash } from 'node:crypto'
import { isIP } from 'node:net'
import type { QueryResultRow } from 'pg'
import { query } from '@/lib/db/pool'

export type RateLimitOptions = {
  windowMs: number
  max: number
}

export type RateLimitResult = {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

interface RateLimitRow extends QueryResultRow {
  request_count: number
  reset_at: Date | string
  retry_after_seconds: number
}

const KEY_HASH_PREFIX = 'quartier-rate-limit:v1:'
const UNKNOWN_CLIENT_IP = 'unknown'
const EXPIRED_BUCKET_BATCH_SIZE = 100

/**
 * A single atomic UPSERT is the authority for the durable limiter.
 *
 * Concurrency: `ON CONFLICT ... DO UPDATE` takes a row lock, so concurrent
 * serverless invocations serialize on the same bucket and each observes the
 * previous counter. Window boundary: an expired `reset_at` starts a fresh
 * window, otherwise the counter is incremented. The database clock is used so
 * all instances share the same window even with skewed application clocks.
 */
const CONSUME_RATE_LIMIT_SQL = `
  INSERT INTO public.rate_limit_buckets AS bucket (
    key_hash,
    request_count,
    reset_at,
    updated_at
  )
  VALUES (
    $1,
    1,
    NOW() + make_interval(secs => $2::double precision / 1000.0),
    NOW()
  )
  ON CONFLICT (key_hash) DO UPDATE
     SET request_count = CASE
           WHEN bucket.reset_at <= NOW() THEN 1
           ELSE bucket.request_count + 1
         END,
         reset_at = CASE
           WHEN bucket.reset_at <= NOW()
             THEN NOW() + make_interval(secs => $2::double precision / 1000.0)
           ELSE bucket.reset_at
         END,
         updated_at = NOW()
  RETURNING
    request_count,
    reset_at,
    GREATEST(CEIL(EXTRACT(EPOCH FROM (reset_at - NOW()))), 1)::int AS retry_after_seconds
`

/**
 * Removes a bounded batch of expired buckets on each consume so the table cannot
 * grow without limit. The indexed `reset_at` column drives the scan,
 * `SKIP LOCKED` avoids waiting on rows other requests are refreshing, the
 * current bucket is excluded, and the outer predicate is re-checked so a
 * concurrently refreshed bucket cannot be deleted. Cleanup is opportunistic and
 * must never turn a successful consume into an authentication failure.
 */
const CLEANUP_EXPIRED_RATE_LIMITS_SQL = `
  DELETE FROM public.rate_limit_buckets
  WHERE key_hash IN (
    SELECT expired.key_hash
    FROM public.rate_limit_buckets AS expired
    WHERE expired.reset_at < NOW()
      AND expired.key_hash <> $1
    ORDER BY expired.reset_at
    LIMIT ${EXPIRED_BUCKET_BATCH_SIZE}
    FOR UPDATE SKIP LOCKED
  )
  AND reset_at < NOW()
`

const RESET_RATE_LIMIT_SQL =
  'DELETE FROM public.rate_limit_buckets WHERE key_hash = $1'

/**
 * Hashes the limiter identity (IP address, username, ...) before it reaches the
 * database. The raw value and the hash are never logged, returned or exposed.
 */
function hashRateLimitKey(key: string): string {
  return createHash('sha256')
    .update(`${KEY_HASH_PREFIX}${key}`, 'utf8')
    .digest('hex')
}

function isTruthyEnvFlag(value: string | undefined): boolean {
  if (!value) {
    return false
  }

  const normalized = value.trim().toLowerCase()
  return normalized !== '' && normalized !== '0' && normalized !== 'false'
}

function isVercelRuntime(): boolean {
  return isTruthyEnvFlag(process.env.VERCEL)
}

/**
 * Vercel overwrites the forwarding headers at its edge, so they are trusted
 * there. Outside Vercel they are only a development/test convenience: on an
 * arbitrary self-hosted production deployment a client can spoof
 * `x-forwarded-for`, therefore trust requires an explicit `TRUST_PROXY` opt-in
 * and a reverse proxy that overwrites the header. The default is fail-closed
 * (`unknown`) rather than trusting attacker-controlled input.
 */
function mayTrustForwardedHeaders(): boolean {
  if (isVercelRuntime()) {
    return true
  }

  if (process.env.NODE_ENV !== 'production') {
    return true
  }

  return isTruthyEnvFlag(process.env.TRUST_PROXY)
}

/**
 * Accepts only the first forwarded value, trims it, strips IPv6 brackets and
 * validates it with Node's `net.isIP`. Invalid input becomes `null` so callers
 * fall back to another trusted header or the stable `unknown` sentinel instead
 * of storing raw attacker text.
 */
function normalizeIp(raw: string | null): string | null {
  const first = raw?.split(',')[0]?.trim()
  if (!first) {
    return null
  }

  const candidate =
    first.startsWith('[') && first.endsWith(']') ? first.slice(1, -1) : first

  if (isIP(candidate) === 0) {
    return null
  }

  // Lower-cased IPv6 keeps differently-cased textual forms in one bucket.
  return candidate.toLowerCase()
}

/**
 * Resolves the client IP from proxy headers.
 *
 * On Vercel, `x-vercel-forwarded-for` is preferred because it stays correct
 * when another proxy sits in front of Vercel; the overwritten
 * `x-forwarded-for` is the fallback. Elsewhere the development/test headers are
 * accepted only when `mayTrustForwardedHeaders()` allows it. Missing or invalid
 * values always collapse to `unknown`.
 */
export function getClientIp(headers: Headers): string {
  if (!mayTrustForwardedHeaders()) {
    return UNKNOWN_CLIENT_IP
  }

  if (isVercelRuntime()) {
    const vercelIp = normalizeIp(headers.get('x-vercel-forwarded-for'))
    if (vercelIp) {
      return vercelIp
    }

    return normalizeIp(headers.get('x-forwarded-for')) ?? UNKNOWN_CLIENT_IP
  }

  const forwardedFor = headers.get('x-forwarded-for')
  if (forwardedFor !== null) {
    return normalizeIp(forwardedFor) ?? UNKNOWN_CLIENT_IP
  }

  return normalizeIp(headers.get('x-real-ip')) ?? UNKNOWN_CLIENT_IP
}

async function cleanupExpiredBuckets(currentKeyHash: string): Promise<void> {
  try {
    await query(CLEANUP_EXPIRED_RATE_LIMITS_SQL, [currentKeyHash])
  } catch {
    // Cleanup is opportunistic. The consume query above already succeeded, so
    // a failed cleanup must not disable the limiter or fail the login.
  }
}

/**
 * Atomically consumes one attempt from the durable bucket.
 *
 * The database is the authority. Any database failure is re-thrown so callers
 * can fail closed instead of silently disabling rate limiting.
 */
export async function consumeRateLimit(
  key: string,
  options: RateLimitOptions,
): Promise<RateLimitResult> {
  if (!key) {
    throw new Error('Rate-limit key is required.')
  }

  if (!Number.isFinite(options.windowMs) || options.windowMs <= 0) {
    throw new Error('Rate-limit window is invalid.')
  }

  if (!Number.isFinite(options.max) || options.max < 0) {
    throw new Error('Rate-limit maximum is invalid.')
  }

  const keyHash = hashRateLimitKey(key)
  const { rows } = await query<RateLimitRow>(CONSUME_RATE_LIMIT_SQL, [
    keyHash,
    options.windowMs,
  ])

  const row = rows[0]
  if (!row) {
    throw new Error('Rate-limit consumption returned no row.')
  }

  const count = Number(row.request_count)
  const retryAfterSeconds = Number(row.retry_after_seconds)

  await cleanupExpiredBuckets(keyHash)

  return {
    allowed: count <= options.max,
    remaining: Math.max(options.max - count, 0),
    retryAfterSeconds: Number.isFinite(retryAfterSeconds)
      ? Math.max(Math.ceil(retryAfterSeconds), 1)
      : Math.max(Math.ceil(options.windowMs / 1000), 1),
  }
}

/**
 * Clears a bucket after a successful login so the next window starts fresh.
 */
export async function resetRateLimit(key: string): Promise<void> {
  if (!key) {
    return
  }

  await query(RESET_RATE_LIMIT_SQL, [hashRateLimitKey(key)])
}
