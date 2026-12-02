import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  isAllowedImageUrl,
  isAllowedProtectedImageUrl,
} from '@/lib/security/imageValidation'

const ORIGINAL_BASE_URL = process.env.NEXT_PUBLIC_BASE_URL

function restoreEnv(key: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[key]
  } else {
    process.env[key] = value
  }
}

describe('image URL validation', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_BASE_URL = 'https://quartier.test'
  })

  afterEach(() => {
    restoreEnv('NEXT_PUBLIC_BASE_URL', ORIGINAL_BASE_URL)
  })

  it('accepts relative and same-origin protected file paths', () => {
    expect(isAllowedProtectedImageUrl('/api/files/internal/owner/bild.png')).toBe(true)
    expect(
      isAllowedProtectedImageUrl('https://quartier.test/api/files/internal/owner/bild.webp')
    ).toBe(true)
  })

  it('accepts admin protected file paths generated for Neon admins', () => {
    const adminPath = '/api/files/admin/admin-user-1/1700000000000-bild.png'

    expect(isAllowedProtectedImageUrl(adminPath)).toBe(true)
    expect(isAllowedProtectedImageUrl(`https://quartier.test${adminPath}`)).toBe(true)
    expect(isAllowedImageUrl(adminPath)).toBe(true)
    expect(isAllowedProtectedImageUrl('/api/files/admin/%2e%2e/1700000000000-bild.png')).toBe(
      false
    )
  })

  it('rejects foreign, protocol-relative and unsafe protected paths', () => {
    expect(
      isAllowedProtectedImageUrl('https://evil.example.test/api/files/internal/owner/bild.png')
    ).toBe(false)
    expect(isAllowedProtectedImageUrl('//evil.example.test/api/files/internal/owner/bild.png')).toBe(
      false
    )
    expect(isAllowedProtectedImageUrl('/api/files/internal/%2e%2e/bild.png')).toBe(false)
    expect(isAllowedProtectedImageUrl('/api/files/internal/owner/bild.gif')).toBe(false)
    expect(isAllowedProtectedImageUrl('https://storage.example.test/uploads/internal/a/b.png')).toBe(
      false
    )
  })

  it('rejects legacy absolute storage URLs', () => {
    const legacyUrl = 'https://storage.example.test/storage/v1/object/public/uploads/internal/a/b.png'

    expect(isAllowedProtectedImageUrl(legacyUrl)).toBe(false)
    expect(isAllowedImageUrl(legacyUrl)).toBe(false)
  })

  it('exposes the same protected-only contract through both helpers', () => {
    expect(isAllowedImageUrl('/api/files/internal/owner/bild.png')).toBe(true)
    expect(isAllowedImageUrl('https://evil.example.test/bild.png')).toBe(false)
  })
})
