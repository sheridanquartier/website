import { NextResponse } from 'next/server'

function firstHeaderValue(value: string | null): string | null {
  if (!value) {
    return null
  }

  const first = value.split(',')[0]?.trim()
  return first || null
}

/**
 * Verifies that a state-changing request originates from the same origin.
 *
 * Browsers send `Origin` for cross-origin and same-origin POST/PATCH/DELETE
 * requests. When it is present we require an exact host match (and protocol in
 * production). If it is absent we fall back to `Sec-Fetch-Site`; non-browser
 * clients are only allowed outside production.
 */
export function isSameOriginRequest(request: Request): boolean {
  const requestUrl = new URL(request.url)
  const origin = request.headers.get('origin')

  if (origin) {
    let originUrl: URL

    try {
      originUrl = new URL(origin)
    } catch {
      return false
    }

    const expectedHost = firstHeaderValue(request.headers.get('x-forwarded-host')) || requestUrl.host
    const forwardedProto = firstHeaderValue(request.headers.get('x-forwarded-proto'))
    const expectedProtocol = forwardedProto ? `${forwardedProto}:` : requestUrl.protocol

    if (originUrl.host !== expectedHost) {
      return false
    }

    if (process.env.NODE_ENV === 'production' && originUrl.protocol !== expectedProtocol) {
      return false
    }

    return true
  }

  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite) {
    return fetchSite === 'same-origin' || fetchSite === 'none'
  }

  // Non-browser clients (tests, server-to-server) are allowed outside production.
  return process.env.NODE_ENV !== 'production'
}

/**
 * Returns a ready-to-use 403 response for cross-origin requests, otherwise null.
 */
export function rejectCrossOriginRequest(request: Request): NextResponse | null {
  if (isSameOriginRequest(request)) {
    return null
  }

  return NextResponse.json({ error: 'Ungültige Anfrageherkunft' }, { status: 403 })
}
