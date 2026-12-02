import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import { POST } from '@/app/api/intern/upload-image/route'

const {
  mockSend,
  mockGetInternalSession,
  mockGetInternalOwner,
  mockGetSession,
  mockGetUserProfile,
} = vi.hoisted(() => ({
  mockSend: vi.fn(),
  mockGetInternalSession: vi.fn(),
  mockGetInternalOwner: vi.fn(),
  mockGetSession: vi.fn(),
  mockGetUserProfile: vi.fn(),
}))

vi.mock('@/lib/auth/internal', () => ({
  getInternalSession: mockGetInternalSession,
  getInternalOwner: mockGetInternalOwner,
}))

vi.mock('@/lib/auth/neon', () => ({
  auth: {
    getSession: mockGetSession,
  },
}))

vi.mock('@/lib/db/repositories/users', () => ({
  getUserProfile: mockGetUserProfile,
}))

vi.mock('@/lib/storage/client', () => ({
  getS3Client: () => ({ send: mockSend }),
}))

function adminProfile(role: 'community_admin' | 'superadmin' = 'community_admin') {
  return {
    id: 'admin-user-1',
    role,
    community: role === 'community_admin' ? 'wogenau' : null,
    display_name: 'Admin',
    created_at: new Date(),
    updated_at: new Date(),
  }
}

const MAX_FILE_SIZE = 1024 * 1024

// Minimal, real 1x1 images. The route must detect the format from these magic
// bytes rather than trusting the declared MIME type or filename.
const IMAGES = {
  jpg: {
    label: 'JPEG',
    name: 'bild.jpg',
    mimeType: 'image/jpeg',
    bytes: Buffer.from(
      '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
      'base64'
    ),
  },
  png: {
    label: 'PNG',
    name: 'bild.png',
    mimeType: 'image/png',
    bytes: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    ),
  },
  webp: {
    label: 'WebP',
    name: 'bild.webp',
    mimeType: 'image/webp',
    bytes: Buffer.from(
      'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=',
      'base64'
    ),
  },
} as const

function createUploadRequest(file: File, headers: HeadersInit = {}) {
  const formData = new FormData()
  formData.append('file', file)

  return new NextRequest('https://quartier.test/api/intern/upload-image', {
    method: 'POST',
    body: formData,
    headers,
  })
}

describe('POST /api/intern/upload-image', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetInternalSession.mockResolvedValue({ authenticated: true, sid: 'session-1' })
    mockGetInternalOwner.mockResolvedValue('owner-1')
    mockGetSession.mockResolvedValue({ data: null })
    mockGetUserProfile.mockResolvedValue(null)
    mockSend.mockResolvedValue({})
  })

  it('rejects unauthenticated uploads', async () => {
    mockGetInternalSession.mockResolvedValue(null)

    const response = await POST(
      createUploadRequest(new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType }))
    )

    expect(response.status).toBe(401)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it.each(Object.values(IMAGES))(
    'uploads a valid $label image to the private uploads bucket and returns a protected URL',
    async ({ bytes, name, mimeType }) => {
      const response = await POST(createUploadRequest(new File([bytes], name, { type: mimeType })))

      expect(response.status).toBe(200)

      const payload = await response.json()
      expect(payload).toEqual({
        url: expect.stringMatching(
          /^\/api\/files\/internal\/owner-1\/\d+-bild\.(jpg|png|webp)$/
        ),
        publicUrl: payload.url,
      })

      expect(mockSend).toHaveBeenCalledTimes(1)
      const command = mockSend.mock.calls[0][0] as PutObjectCommand

      expect(command).toBeInstanceOf(PutObjectCommand)
      expect(command.input).toMatchObject({
        Bucket: 'uploads',
        Key: expect.stringMatching(/^internal\/owner-1\/\d+-bild\.(jpg|png|webp)$/),
        ContentType: mimeType,
        ContentLength: bytes.length,
      })
      expect(command.input.ACL).toBeUndefined()
      expect(Buffer.isBuffer(command.input.Body)).toBe(true)
      expect(Array.from(command.input.Body as Buffer)).toEqual(Array.from(bytes))
    }
  )

  it('allows an explicit Neon admin and uses the admin user namespace', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockGetSession.mockResolvedValue({ data: { user: { id: 'admin-user-1' } } })
    mockGetUserProfile.mockResolvedValue(adminProfile())

    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType })
      )
    )

    expect(response.status).toBe(200)

    const payload = await response.json()
    expect(payload.url).toMatch(/^\/api\/files\/admin\/admin-user-1\/\d+-bild\.jpg$/)

    const command = mockSend.mock.calls[0][0] as PutObjectCommand
    expect(command.input.Key).toMatch(/^admin\/admin-user-1\/\d+-bild\.jpg$/)
  })

  it('prefers an explicit admin namespace over a resident owner cookie', async () => {
    mockGetSession.mockResolvedValue({ data: { user: { id: 'admin-user-1' } } })
    mockGetUserProfile.mockResolvedValue(adminProfile('superadmin'))

    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType })
      )
    )

    expect(response.status).toBe(200)

    const command = mockSend.mock.calls[0][0] as PutObjectCommand
    expect(command.input.Key).toMatch(/^admin\/admin-user-1\/\d+-bild\.jpg$/)
    expect(command.input.Key).not.toContain('owner-1')
  })

  it('denies a Neon user without an explicit admin role', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockGetSession.mockResolvedValue({ data: { user: { id: 'resident-user-1' } } })
    mockGetUserProfile.mockResolvedValue({
      id: 'resident-user-1',
      role: 'resident',
      community: 'wogenau',
      display_name: null,
      created_at: new Date(),
      updated_at: new Date(),
    })

    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType })
      )
    )

    expect(response.status).toBe(401)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('falls back to a valid resident session when the Neon admin lookup fails', async () => {
    mockGetSession.mockRejectedValue(new Error('missing NEON_AUTH config'))

    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType })
      )
    )

    expect(response.status).toBe(200)

    const command = mockSend.mock.calls[0][0] as PutObjectCommand
    expect(command.input.Key).toMatch(/^internal\/owner-1\/\d+-bild\.jpg$/)
  })

  it('returns a safe server error when Neon auth lookup fails', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockGetSession.mockRejectedValue(new Error('missing NEON_AUTH config'))

    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType })
      )
    )

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('sanitizes filenames and never lets traversal characters reach the object key', async () => {
    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], '../../etc/passwd.jpg', { type: IMAGES.jpg.mimeType })
      )
    )

    expect(response.status).toBe(200)

    const command = mockSend.mock.calls[0][0] as PutObjectCommand
    expect(command.input.Key).toMatch(/^internal\/owner-1\/\d+-etc-passwd\.jpg$/)
    expect(command.input.Key).not.toContain('..')
  })

  it('rejects unsupported declared file types', async () => {
    const response = await POST(
      createUploadRequest(new File([IMAGES.png.bytes], 'bild.gif', { type: 'image/gif' }))
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Bitte JPG, PNG oder WebP hochladen',
    })
    expect(mockSend).not.toHaveBeenCalled()
  })

  it.each([
    ['PNG bytes declared as JPEG', IMAGES.png.bytes, 'image/jpeg'],
    ['JPEG bytes declared as PNG', IMAGES.jpg.bytes, 'image/png'],
    ['WebP bytes declared as JPEG', IMAGES.webp.bytes, 'image/jpeg'],
    ['non-image bytes declared as JPEG', Buffer.from('definitely not an image'), 'image/jpeg'],
  ])('rejects %s', async (_label, bytes, declaredType) => {
    const response = await POST(
      createUploadRequest(new File([bytes], 'bild.jpg', { type: declaredType }))
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Bitte JPG, PNG oder WebP hochladen',
    })
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('rejects files larger than 1 MB even when the magic bytes are valid', async () => {
    const oversize = new Uint8Array(MAX_FILE_SIZE + 1)
    oversize.set([0xff, 0xd8, 0xff], 0)

    const response = await POST(
      createUploadRequest(new File([oversize], 'gross.jpg', { type: 'image/jpeg' }))
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Das Bild ist zu groß. Maximal 1 MB.',
    })
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('rejects empty files', async () => {
    const response = await POST(createUploadRequest(new File([], 'leer.jpg', { type: 'image/jpeg' })))

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Das Bild ist zu groß. Maximal 1 MB.',
    })
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('rejects cross-origin uploads before checking the session', async () => {
    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType }),
        { origin: 'https://evil.example.test' }
      )
    )

    expect(response.status).toBe(403)
    expect(mockGetInternalSession).not.toHaveBeenCalled()
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('returns a server error when the storage write fails', async () => {
    mockSend.mockRejectedValue(new Error('S3 unavailable'))

    const response = await POST(
      createUploadRequest(
        new File([IMAGES.jpg.bytes], IMAGES.jpg.name, { type: IMAGES.jpg.mimeType })
      )
    )

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Upload fehlgeschlagen' })
  })
})
