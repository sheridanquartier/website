import { describe, expect, it } from 'vitest'
import {
  ADMIN_OBJECT_PREFIX,
  buildProtectedFileUrl,
  contentTypeForUploadObjectKey,
  extractUploadObjectKey,
  getUploadObjectNamespace,
  INTERNAL_OBJECT_PREFIX,
  isSafeProtectedFilePath,
  isSafeUploadObjectKey,
} from '@/lib/storage/fileUrl'

const VALID_KEY = 'internal/owner-1/1700000000000-bild.png'
const VALID_ADMIN_KEY = 'admin/admin-user-1/1700000000000-bild.png'

describe('protected file URL helpers', () => {
  it('recognizes only generated internal and admin object keys', () => {
    expect(isSafeUploadObjectKey(VALID_KEY)).toBe(true)
    expect(isSafeUploadObjectKey('internal/owner-1/1700000000000-bild.webp')).toBe(true)
    expect(isSafeUploadObjectKey('internal/owner-1/1700000000000-bild.jpg')).toBe(true)
    expect(isSafeUploadObjectKey(VALID_ADMIN_KEY)).toBe(true)

    expect(isSafeUploadObjectKey('internal/../1700000000000-bild.png')).toBe(false)
    expect(isSafeUploadObjectKey('internal/owner-1/../bild.png')).toBe(false)
    expect(isSafeUploadObjectKey('internal/%2e%2e/1700000000000-bild.png')).toBe(false)
    expect(isSafeUploadObjectKey('internal/owner-1/..%2fbild.png')).toBe(false)
    expect(isSafeUploadObjectKey('internal\\owner-1\\bild.png')).toBe(false)
    expect(isSafeUploadObjectKey('other/owner-1/bild.png')).toBe(false)
    expect(isSafeUploadObjectKey('internal/owner-1/bild.gif')).toBe(false)
    expect(isSafeUploadObjectKey('internal/owner-1/BILD.png')).toBe(false)
  })

  it('reports the namespace of safe keys', () => {
    expect(getUploadObjectNamespace(VALID_KEY)).toBe(INTERNAL_OBJECT_PREFIX)
    expect(getUploadObjectNamespace(VALID_ADMIN_KEY)).toBe(ADMIN_OBJECT_PREFIX)
    expect(getUploadObjectNamespace('other/owner/bild.png')).toBeNull()
  })

  it('validates protected paths from the raw pathname', () => {
    expect(isSafeProtectedFilePath(`/api/files/${VALID_KEY}`)).toBe(true)
    expect(isSafeProtectedFilePath(`/api/files/${VALID_ADMIN_KEY}`)).toBe(true)
    expect(isSafeProtectedFilePath('/api/files/internal/%2e%2e/bild.png')).toBe(false)
    expect(isSafeProtectedFilePath('/api/files/internal//bild.png')).toBe(false)
    expect(isSafeProtectedFilePath('/storage/v1/object/public/uploads/internal/a/b.png')).toBe(
      false
    )
  })

  it('builds absolute and relative protected URLs', () => {
    expect(buildProtectedFileUrl(VALID_KEY, 'https://quartier.test')).toBe(
      `https://quartier.test/api/files/${VALID_KEY}`
    )
    expect(buildProtectedFileUrl(VALID_KEY)).toBe(`/api/files/${VALID_KEY}`)
    expect(buildProtectedFileUrl(VALID_KEY, 'https://quartier.test/some/path')).toBe(
      `https://quartier.test/api/files/${VALID_KEY}`
    )
  })

  it('refuses to build a URL for an unsafe key', () => {
    expect(() => buildProtectedFileUrl('../secret.jpg', 'https://quartier.test')).toThrow(
      'Ungültiger Storage-Key'
    )
  })

  it('extracts keys only from protected paths', () => {
    expect(extractUploadObjectKey(`/api/files/${VALID_KEY}`)).toBe(VALID_KEY)
    expect(extractUploadObjectKey(`/api/files/${VALID_ADMIN_KEY}`)).toBe(VALID_ADMIN_KEY)
    expect(extractUploadObjectKey(`https://quartier.test/api/files/${VALID_KEY}?v=1`)).toBe(
      VALID_KEY
    )

    expect(extractUploadObjectKey('/api/files/internal/%2e%2e/secret.png')).toBeNull()
    expect(extractUploadObjectKey('/api/files/other/owner/bild.png')).toBeNull()
    expect(extractUploadObjectKey('//evil.example.test/api/files/internal/a/b.png')).toBeNull()
    expect(
      extractUploadObjectKey(
        'https://legacy.example.test/storage/v1/object/public/uploads/internal/a/b.png'
      )
    ).toBeNull()
  })

  it('maps safe extensions to content types', () => {
    expect(contentTypeForUploadObjectKey(VALID_KEY)).toBe('image/png')
    expect(contentTypeForUploadObjectKey('internal/a/b.jpg')).toBe('image/jpeg')
    expect(contentTypeForUploadObjectKey('internal/a/b.webp')).toBe('image/webp')
  })
})
