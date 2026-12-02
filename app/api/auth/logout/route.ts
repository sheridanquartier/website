import { NextRequest, NextResponse } from 'next/server'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'

/**
 * Logout-Endpoint für internen Bereich
 * Löscht Cookie und leitet zu Startseite weiter
 */
export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOriginRequest(request)
  if (crossOrigin) {
    return crossOrigin
  }

  const response = NextResponse.redirect(new URL('/', request.url), 303)

  response.cookies.set('quartier_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  })

  response.cookies.set('quartier_owner', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  })

  return response
}
