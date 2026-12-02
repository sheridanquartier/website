import * as jose from 'jose'
import { getCookieSecret } from '@/lib/security/env'
import { assertServerOnly } from '@/lib/security/serverOnly'

assertServerOnly('lib/auth/cookies')

const SESSION_DURATION = '7d'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

export interface SignedCookiePayload extends jose.JWTPayload {
  authenticated?: boolean
  sid?: string
  ownerId?: string
}

function getSecret(): Uint8Array {
  return new TextEncoder().encode(getCookieSecret())
}

/**
 * Signiert ein Cookie-Payload mit JWT
 */
export async function signCookie(payload: SignedCookiePayload): Promise<string> {
  return await new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(SESSION_DURATION)
    .setIssuedAt()
    .sign(getSecret())
}

/**
 * Verifiziert und dekodiert ein signiertes Cookie
 */
export async function verifyCookie(token: string): Promise<SignedCookiePayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, getSecret())
    return payload as SignedCookiePayload
  } catch (error) {
    return null
  }
}
