import { loadEnvConfig } from '@next/env'

// Playwright specs run in their own Node process. Load the same local Next
// environment the dev server uses so credentialed journeys can be attempted
// without reading .env.local directly or printing any value.
loadEnvConfig(process.cwd())

const internalPassword = process.env.INTERNAL_PASSWORD ?? ''
const cookieSecret = process.env.COOKIE_SECRET ?? ''
const adminUsername = process.env.ADMIN_USERNAME ?? process.env.ADMIN_EMAIL ?? ''
const adminPassword = process.env.ADMIN_PASSWORD ?? ''

export const hasInternalPassword = internalPassword.length > 0
export const hasUsableCookieSecret = cookieSecret.length >= 32
export const hasAdminCredentials = adminUsername.length > 0 && adminPassword.length > 0

export function getInternalPassword(): string {
  if (!hasInternalPassword) {
    throw new Error('INTERNAL_PASSWORD is not configured')
  }

  return internalPassword
}

export function getAdminCredentials(): { username: string; password: string } {
  if (!hasAdminCredentials) {
    throw new Error('Authorized admin credentials are not configured')
  }

  return { username: adminUsername, password: adminPassword }
}
