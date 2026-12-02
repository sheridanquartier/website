import { NextRequest, NextResponse } from 'next/server'
import { getNeonAuth } from '@/lib/auth/neon'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'

/**
 * Logout-Endpoint für den Admin-Bereich.
 * Beendet die Neon Managed Auth Session und leitet zum Login weiter.
 */
export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOriginRequest(request)
  if (crossOrigin) {
    return crossOrigin
  }

  try {
    await getNeonAuth().signOut()
  } catch {
    // The redirect still clears the browser's path back to the login form even
    // when the upstream auth server is temporarily unavailable.
  }

  return NextResponse.redirect(new URL('/admin/login', request.url), 303)
}
