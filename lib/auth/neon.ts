import { createNeonAuth, type NeonAuth } from '@neon/auth/next/server'
import { getNeonAuthConfig } from '@/lib/auth/neonConfig'
import { assertServerOnly } from '@/lib/security/serverOnly'

assertServerOnly('lib/auth/neon')

let neonAuth: NeonAuth | null = null
let neonAuthHandler: ReturnType<NeonAuth['handler']> | null = null

/**
 * Returns the lazy Neon Auth server singleton.
 *
 * The singleton is created on first use rather than at module load so that an
 * unconfigured environment fails at the auth boundary and never during a build
 * that only inspects route files.
 */
export function getNeonAuth(): NeonAuth {
  if (!neonAuth) {
    neonAuth = createNeonAuth(getNeonAuthConfig())
  }

  return neonAuth
}

/**
 * Returns the Next.js catch-all route handlers for `/api/auth/[...path]`.
 */
export function getNeonAuthHandler() {
  if (!neonAuthHandler) {
    neonAuthHandler = getNeonAuth().handler()
  }

  return neonAuthHandler
}

/**
 * Convenience server export for consumers that expect `auth.getSession()` or
 * `auth.signOut()` directly. The proxy delegates every access to the lazy
 * singleton, so importing this module never validates the environment.
 */
export const auth: NeonAuth = new Proxy({} as NeonAuth, {
  get(_target, property) {
    const instance = getNeonAuth()
    const value = Reflect.get(instance, property, instance)

    return typeof value === 'function' ? value.bind(instance) : value
  },
})
