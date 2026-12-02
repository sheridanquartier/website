import { assertServerOnly } from '@/lib/security/serverOnly'

assertServerOnly('lib/security/env')

export const MIN_COOKIE_SECRET_LENGTH = 32

/**
 * Returns the cookie signing secret or throws when it is missing/invalid.
 *
 * Failing closed here guarantees that we never sign or verify JWTs with an
 * empty key, even if the environment is misconfigured at runtime.
 */
export function getCookieSecret(): string {
  const secret = process.env.COOKIE_SECRET

  if (!secret || secret.length < MIN_COOKIE_SECRET_LENGTH) {
    throw new Error(
      `COOKIE_SECRET muss gesetzt sein und mindestens ${MIN_COOKIE_SECRET_LENGTH} Zeichen lang sein.`
    )
  }

  return secret
}

/**
 * Returns the shared internal password or throws when it is missing.
 */
export function getInternalPassword(): string {
  const password = process.env.INTERNAL_PASSWORD

  if (!password || password.length === 0) {
    throw new Error('INTERNAL_PASSWORD muss gesetzt sein.')
  }

  return password
}
