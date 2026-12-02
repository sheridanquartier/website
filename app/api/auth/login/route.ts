import { NextRequest, NextResponse } from 'next/server'
import { signCookie } from '@/lib/auth/cookies'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'
import { getInternalPassword } from '@/lib/security/env'
import { consumeRateLimit, getClientIp, resetRateLimit } from '@/lib/security/rateLimit'

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

/**
 * Login-Endpoint für internen Bereich
 * Prüft Passwort und setzt signiertes Cookie
 */
export async function POST(request: NextRequest) {
  try {
    // Reject a cross-origin request before reading credentials.
    const crossOrigin = rejectCrossOriginRequest(request)
    if (crossOrigin) {
      return crossOrigin
    }

    const { password } = await request.json()
    const ip = getClientIp(request.headers)
    const rateLimitKey = `internal-login:${ip}`
    const rateLimit = await consumeRateLimit(rateLimitKey, {
      windowMs: 15 * 60 * 1000,
      max: 10,
    })

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Zu viele Anmeldeversuche. Bitte später erneut versuchen.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
        }
      )
    }

    // Missing configuration throws here and fails the login closed.
    const expectedPassword = getInternalPassword()

    // Passwort-Vergleich
    if (typeof password !== 'string' || password.length === 0 || password !== expectedPassword) {
      return NextResponse.json(
        { error: 'Falsches Passwort' },
        { status: 401 }
      )
    }

    const ownerId = crypto.randomUUID()
    const sid = crypto.randomUUID()

    // Cookie signieren – the session is the single source of truth for ownerId.
    const token = await signCookie({
      authenticated: true,
      sid,
      ownerId,
      timestamp: Date.now()
    })

    const ownerToken = await signCookie({
      ownerId,
      timestamp: Date.now()
    })

    // Response mit Cookie
    const response = NextResponse.json({ success: true })

    response.cookies.set('quartier_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: '/'
    })

    // Legacy cookie kept for UX/backwards compatibility; auth never trusts it.
    response.cookies.set('quartier_owner', ownerToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: '/'
    })

    await resetRateLimit(rateLimitKey)

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
}
