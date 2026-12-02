import { NextRequest, NextResponse } from 'next/server'
import { getAdminAccessFromProfile } from '@/lib/auth/admin'
import { findAdminByUsername, toAdminLoginIdentity } from '@/lib/auth/adminUsernames'
import { getNeonAuthHandler } from '@/lib/auth/neon'
import { getUserProfile } from '@/lib/db/repositories/users'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'
import { consumeRateLimit, getClientIp, resetRateLimit } from '@/lib/security/rateLimit'

const INVALID_CREDENTIALS = 'Ungültige Anmeldedaten'
const TOO_MANY_ATTEMPTS = 'Zu viele Anmeldeversuche. Bitte später erneut versuchen.'
const NEON_AUTH_COOKIE_PREFIX = '__Secure-neon-auth'
const SESSION_DATA_COOKIE_NAME = `${NEON_AUTH_COOKIE_PREFIX}.local.session_data`

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const IP_RATE_LIMIT_MAX = 20
const ACCOUNT_RATE_LIMIT_MAX = 5

interface AuthProxyRouteContext {
  params: Promise<{ path: string[] }>
}

/**
 * Calls the official Neon Auth catch-all handler in-process.
 *
 * The SDK's Next.js server methods derive the upstream `Origin` only from the
 * incoming Origin/Referer headers. Requests made by server-to-server clients
 * such as Playwright's APIRequestContext carry neither, so the SDK sends an
 * empty Origin together with a Cookie header and the Better Auth origin check
 * rejects the sign-in. The catch-all proxy in contrast falls back to the
 * request URL origin. Using a same-origin request URL keeps those logins valid
 * while the fixed `path` keeps this endpoint from proxying anywhere else.
 */
function postToNeonAuth(
  request: NextRequest,
  path: string[],
  options: { body?: string; cookie?: string } = {},
): Promise<Response> {
  const url = new URL(request.url)
  url.search = ''

  const headers = new Headers()
  if (options.body !== undefined) {
    headers.set('content-type', 'application/json')
  }
  if (options.cookie) {
    headers.set('cookie', options.cookie)
  }

  const proxyRequest = new Request(url, {
    method: 'POST',
    headers,
    body: options.body,
  })
  const context: AuthProxyRouteContext = {
    params: Promise.resolve({ path }),
  }

  return getNeonAuthHandler().POST(proxyRequest, context)
}

function readSetCookies(response: Response): string[] {
  return response.headers.getSetCookie()
}

function toCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((setCookie) => setCookie.split(';', 1)[0]?.trim())
    .filter((pair): pair is string => Boolean(pair && pair.includes('=')))
    .join('; ')
}

function clearCookie(setCookie: string): string | null {
  const [pair] = setCookie.split(';', 1)
  const name = pair?.split('=', 1)[0]?.trim()
  if (!name) {
    return null
  }

  const attributes = setCookie.split(';').slice(1).map((value) => value.trim())
  const path = attributes.find((value) => /^path=/i.test(value)) ?? 'Path=/'
  const domain = attributes.find((value) => /^domain=/i.test(value))

  return [
    `${name}=`,
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    path,
    ...(domain ? [domain] : []),
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
  ].join('; ')
}

function clearedCookies(setCookies: string[]): string[] {
  const cleared = setCookies
    .map((setCookie) => clearCookie(setCookie))
    .filter((value): value is string => Boolean(value))

  if (!cleared.some((value) => value.startsWith(`${SESSION_DATA_COOKIE_NAME}=`))) {
    const sessionDataCookie = clearCookie(`${SESSION_DATA_COOKIE_NAME}=; Path=/`)
    if (sessionDataCookie) {
      cleared.push(sessionDataCookie)
    }
  }

  return cleared
}

/**
 * Revokes the upstream session created by a successful sign-in whose app
 * profile turns out to be unauthorized. The returned Set-Cookie headers clear
 * the session token and the derived session-data cookie in the browser. If the
 * upstream sign-out is unavailable we still emit local deletions and never
 * forward the sign-in cookies, so no unauthorized session reaches the client.
 */
async function revokeSession(
  request: NextRequest,
  setCookies: string[],
): Promise<string[]> {
  const cookieHeader = toCookieHeader(setCookies)

  if (cookieHeader) {
    try {
      const response = await postToNeonAuth(request, ['sign-out'], { cookie: cookieHeader })
      if (response.ok) {
        const signOutCookies = readSetCookies(response)
        if (signOutCookies.length > 0) {
          return signOutCookies
        }
      }
    } catch {
      // Fall through to local deletion; the browser never received the
      // sign-in cookies because this route has not returned them yet.
    }
  }

  return clearedCookies(setCookies)
}

function jsonWithCookies(
  body: Record<string, unknown>,
  status: number,
  setCookies: string[],
): NextResponse {
  const response = NextResponse.json(body, { status })
  for (const setCookie of setCookies) {
    response.headers.append('set-cookie', setCookie)
  }
  return response
}

async function rejectInvalidLogin(
  request: NextRequest,
  setCookies: string[],
): Promise<NextResponse> {
  const clearingCookies = await revokeSession(request, setCookies)
  return jsonWithCookies({ error: INVALID_CREDENTIALS }, 401, clearingCookies)
}

function tooManyAttempts(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: TOO_MANY_ATTEMPTS },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSeconds) },
    },
  )
}

export async function POST(request: NextRequest) {
  try {
    // Reject cross-origin traffic before reading credentials or contacting the
    // Neon Auth proxy.
    const crossOrigin = rejectCrossOriginRequest(request)
    if (crossOrigin) {
      return crossOrigin
    }

    const { username, password } = await request.json()
    const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : ''
    const ip = getClientIp(request.headers)

    // Two durable buckets are consumed before authentication:
    //   * IP-only: stops username rotation from a single source (higher cap).
    //   * IP + normalized account: tightens repeated guesses at one account.
    // Unknown usernames still consume the account bucket under `unknown`.
    //
    // The IP bucket is consumed first and a denial returns immediately. Only an
    // IP request that is still allowed consumes the account bucket, so a blocked
    // source cannot keep creating per-username buckets by rotating usernames.
    // A database failure in either consume propagates to the fail-closed 500.
    const ipRateLimitKey = `admin-login-ip:${ip}`
    const accountRateLimitKey = `admin-login:${ip}:${normalizedUsername || 'unknown'}`

    const ipRateLimit = await consumeRateLimit(ipRateLimitKey, {
      windowMs: RATE_LIMIT_WINDOW_MS,
      max: IP_RATE_LIMIT_MAX,
    })

    if (!ipRateLimit.allowed) {
      return tooManyAttempts(ipRateLimit.retryAfterSeconds)
    }

    const accountRateLimit = await consumeRateLimit(accountRateLimitKey, {
      windowMs: RATE_LIMIT_WINDOW_MS,
      max: ACCOUNT_RATE_LIMIT_MAX,
    })

    if (!accountRateLimit.allowed) {
      return tooManyAttempts(
        Math.max(ipRateLimit.retryAfterSeconds, accountRateLimit.retryAfterSeconds),
      )
    }

    const adminConfig = findAdminByUsername(normalizedUsername)
    if (!adminConfig || typeof password !== 'string' || password.length === 0) {
      return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 })
    }

    const signInResponse = await postToNeonAuth(request, ['sign-in', 'email'], {
      body: JSON.stringify({
        email: toAdminLoginIdentity(adminConfig.loginKey),
        password,
      }),
    })
    const signInCookies = readSetCookies(signInResponse)

    if (!signInResponse.ok) {
      return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 })
    }

    const signInData = (await signInResponse.json().catch(() => null)) as
      | { user?: { id?: unknown } }
      | null
    const userId = typeof signInData?.user?.id === 'string' ? signInData.user.id : null

    if (!userId) {
      return rejectInvalidLogin(request, signInCookies)
    }

    // A valid Neon session alone is not enough: application authorization is
    // always read from the server-side user_profiles table by Neon user id.
    const profile = await getUserProfile(userId)
    const access = getAdminAccessFromProfile(profile)

    if (!access.role) {
      return rejectInvalidLogin(request, signInCookies)
    }

    await Promise.all([
      resetRateLimit(ipRateLimitKey),
      resetRateLimit(accountRateLimitKey),
    ])

    // The upstream body contains the session token, so only the success flag is
    // returned. All Set-Cookie headers (session token and session-data) are
    // forwarded with the SDK-sanitized HttpOnly/SameSite/Secure attributes.
    return jsonWithCookies({ success: true }, 200, signInCookies)
  } catch {
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
}
