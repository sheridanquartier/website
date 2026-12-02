import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  MIN_COOKIE_SECRET_LENGTH,
  getCookieSecret,
  getInternalPassword,
} from '@/lib/security/env'

const originalCookieSecret = process.env.COOKIE_SECRET
const originalInternalPassword = process.env.INTERNAL_PASSWORD

function restore(name: 'COOKIE_SECRET' | 'INTERNAL_PASSWORD', value: string | undefined) {
  if (value === undefined) {
    delete process.env[name]
  } else {
    process.env[name] = value
  }
}

describe('security environment configuration', () => {
  beforeEach(() => {
    process.env.COOKIE_SECRET = 'a'.repeat(MIN_COOKIE_SECRET_LENGTH)
    process.env.INTERNAL_PASSWORD = 'Gemeinschaft'
  })

  afterEach(() => {
    restore('COOKIE_SECRET', originalCookieSecret)
    restore('INTERNAL_PASSWORD', originalInternalPassword)
  })

  it('returns a valid cookie secret', () => {
    expect(getCookieSecret()).toBe('a'.repeat(MIN_COOKIE_SECRET_LENGTH))
  })

  it('throws when COOKIE_SECRET is missing', () => {
    delete process.env.COOKIE_SECRET

    expect(() => getCookieSecret()).toThrow(/COOKIE_SECRET/)
  })

  it('throws when COOKIE_SECRET is too short', () => {
    process.env.COOKIE_SECRET = 'a'.repeat(MIN_COOKIE_SECRET_LENGTH - 1)

    expect(() => getCookieSecret()).toThrow(/COOKIE_SECRET/)
  })

  it('accepts a secret of exactly the minimum length', () => {
    process.env.COOKIE_SECRET = 'b'.repeat(MIN_COOKIE_SECRET_LENGTH)

    expect(getCookieSecret()).toHaveLength(MIN_COOKIE_SECRET_LENGTH)
  })

  it('returns the configured internal password', () => {
    expect(getInternalPassword()).toBe('Gemeinschaft')
  })

  it('throws when INTERNAL_PASSWORD is missing', () => {
    delete process.env.INTERNAL_PASSWORD

    expect(() => getInternalPassword()).toThrow(/INTERNAL_PASSWORD/)
  })

  it('throws when INTERNAL_PASSWORD is empty', () => {
    process.env.INTERNAL_PASSWORD = ''

    expect(() => getInternalPassword()).toThrow(/INTERNAL_PASSWORD/)
  })
})
