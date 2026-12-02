import { isSafeProtectedFilePath } from '@/lib/storage/fileUrl'

export type DetectedImageType = 'jpg' | 'png' | 'webp'

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

function matchesAscii(bytes: Uint8Array, offset: number, value: string): boolean {
  if (bytes.length < offset + value.length) {
    return false
  }

  for (let index = 0; index < value.length; index += 1) {
    if (bytes[offset + index] !== value.charCodeAt(index)) {
      return false
    }
  }

  return true
}

/**
 * Detects the actual image type from its magic bytes instead of trusting the
 * client-provided MIME type or filename.
 */
export function detectImageType(bytes: Uint8Array): DetectedImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg'
  }

  if (
    bytes.length >= PNG_SIGNATURE.length &&
    PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)
  ) {
    return 'png'
  }

  if (matchesAscii(bytes, 0, 'RIFF') && matchesAscii(bytes, 8, 'WEBP')) {
    return 'webp'
  }

  return null
}

export function contentTypeForImageType(type: DetectedImageType): string {
  switch (type) {
    case 'png':
      return 'image/png'
    case 'webp':
      return 'image/webp'
    default:
      return 'image/jpeg'
  }
}

export function mimeTypeMatchesImageType(mimeType: string, type: DetectedImageType): boolean {
  const normalized = mimeType.toLowerCase()

  if (type === 'jpg') {
    return normalized === 'image/jpeg' || normalized === 'image/jpg'
  }

  return normalized === `image/${type}`
}

/**
 * Creates a short, filesystem/storage-safe name segment.
 */
export function sanitizeStorageFileName(value: string, fallback = 'bild'): string {
  const base = value
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 64)

  return base || fallback
}

export function sanitizePathSegment(value: string, fallback = 'unknown'): string {
  const normalized = value.replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 128)
  return normalized || fallback
}

function getConfiguredSiteOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL

  if (!configured) {
    return null
  }

  try {
    return new URL(configured).origin
  } catch {
    return null
  }
}

/**
 * New images live in the private Neon bucket and are served through the
 * authenticated /api/files route. Only safe protected paths are accepted.
 */
export function isAllowedProtectedImageUrl(value: string): boolean {
  if (!value) {
    return false
  }

  let url: URL

  try {
    if (value.startsWith('/')) {
      // Reject protocol-relative URLs before resolving them against the base.
      if (value.startsWith('//') || value.startsWith('/\\')) {
        return false
      }

      url = new URL(value, 'https://protected.invalid')
    } else {
      url = new URL(value)

      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        return false
      }

      const configuredOrigin = getConfiguredSiteOrigin()
      if (configuredOrigin && url.origin !== configuredOrigin) {
        return false
      }
    }
  } catch {
    return false
  }

  return isSafeProtectedFilePath(url.pathname)
}

/**
 * Images are accepted only when they resolve to the authenticated
 * `/api/files/...` route. There is no provider-specific fallback.
 */
export function isAllowedImageUrl(value: string): boolean {
  return isAllowedProtectedImageUrl(value)
}
