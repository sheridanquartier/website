import { assertServerOnly } from '@/lib/security/serverOnly'

assertServerOnly('lib/auth/neonConfig')

export const MIN_NEON_AUTH_COOKIE_SECRET_LENGTH = 32

export interface NeonAuthConfig {
  baseUrl: string
  cookies: {
    secret: string
  }
}

/**
 * Plain HTTP is only acceptable for a local development loopback endpoint.
 * Remote plaintext auth traffic is rejected in every environment and HTTPS is
 * mandatory in production.
 */
function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase()

  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '[::1]' ||
    normalized === '::1'
  )
}

function assertSecureProtocol(url: URL, envName: string): void {
  if (url.protocol === 'https:') {
    return
  }

  if (
    url.protocol === 'http:' &&
    process.env.NODE_ENV !== 'production' &&
    isLoopbackHostname(url.hostname)
  ) {
    return
  }

  throw new Error(`${envName} muss HTTPS verwenden.`)
}

/**
 * Reads and validates the Neon Managed Auth configuration.
 *
 * Kept free of `@neon/auth` imports so the pure validation contract can be
 * tested without loading Next.js server internals. Both values are required.
 * Errors never include the configured value, so a missing or invalid
 * environment fails closed without leaking secrets.
 *
 * Base URLs may use any HTTPS hostname (including a custom domain); only the
 * protocol is constrained, with plain HTTP limited to loopback development.
 */
export function getNeonAuthConfig(): NeonAuthConfig {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim()
  const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET

  if (!baseUrl) {
    throw new Error('NEON_AUTH_BASE_URL muss gesetzt sein.')
  }

  let parsedBaseUrl: URL
  try {
    parsedBaseUrl = new URL(baseUrl)
  } catch {
    throw new Error('NEON_AUTH_BASE_URL ist ungültig.')
  }

  if (parsedBaseUrl.protocol !== 'https:' && parsedBaseUrl.protocol !== 'http:') {
    throw new Error('NEON_AUTH_BASE_URL ist ungültig.')
  }

  assertSecureProtocol(parsedBaseUrl, 'NEON_AUTH_BASE_URL')

  if (!cookieSecret || cookieSecret.length < MIN_NEON_AUTH_COOKIE_SECRET_LENGTH) {
    throw new Error(
      `NEON_AUTH_COOKIE_SECRET muss gesetzt sein und mindestens ${MIN_NEON_AUTH_COOKIE_SECRET_LENGTH} Zeichen lang sein.`
    )
  }

  return {
    baseUrl,
    cookies: {
      secret: cookieSecret,
    },
  }
}
