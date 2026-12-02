import { Readable } from 'node:stream'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { DELETE, GET } from '@/app/api/files/[...key]/route'

const {
  mockSend,
  mockGetInternalSession,
  mockGetInternalOwner,
  mockGetSession,
  mockGetUserProfile,
  mockIsPublishedBlogImageReferenced,
} = vi.hoisted(() => ({
  mockSend: vi.fn(),
  mockGetInternalSession: vi.fn(),
  mockGetInternalOwner: vi.fn(),
  mockGetSession: vi.fn(),
  mockGetUserProfile: vi.fn(),
  mockIsPublishedBlogImageReferenced: vi.fn(),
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

vi.mock('@/lib/db/repositories/blog', () => ({
  isPublishedBlogImageReferenced: mockIsPublishedBlogImageReferenced,
}))

vi.mock('@/lib/storage/client', () => ({
  getS3Client: () => ({ send: mockSend }),
}))

const VALID_KEY = 'internal/owner-1/1700000000000-bild.png'
const VALID_ADMIN_KEY = 'admin/admin-user-1/1700000000000-bild.png'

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

function createRequest(pathname: string, method: 'GET' | 'DELETE' = 'GET', headers: HeadersInit = {}) {
  return new NextRequest(`https://quartier.test${pathname}`, {
    method,
    headers,
  })
}

function createContext(...key: string[]) {
  return { params: Promise.resolve({ key }) }
}

describe('GET /api/files/[...key]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetInternalSession.mockResolvedValue({ authenticated: true, sid: 'session-1' })
    mockGetInternalOwner.mockResolvedValue('owner-1')
    mockGetSession.mockResolvedValue({ data: null })
    mockGetUserProfile.mockResolvedValue(null)
    mockIsPublishedBlogImageReferenced.mockResolvedValue(false)
  })

  it('rejects unauthenticated reads before calling S3', async () => {
    mockGetInternalSession.mockResolvedValue(null)

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(401)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('streams a private object with safe headers', async () => {
    const bytes = Buffer.from('image-bytes')
    mockSend.mockResolvedValue({
      Body: Readable.from([bytes]),
      ContentType: 'image/png',
      ContentLength: bytes.length,
    })

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')
    expect(response.headers.get('content-length')).toBe(String(bytes.length))
    expect(response.headers.get('cache-control')).toContain('private')
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(await response.arrayBuffer()).toEqual(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    )

    const command = mockSend.mock.calls[0][0] as GetObjectCommand
    expect(command).toBeInstanceOf(GetObjectCommand)
    expect(command.input).toEqual({ Bucket: 'uploads', Key: VALID_KEY })
  })

  it('serves a published blog image without a session using bounded public cache', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockIsPublishedBlogImageReferenced.mockResolvedValue(true)
    const bytes = Buffer.from('published-image')
    mockSend.mockResolvedValue({
      Body: Readable.from([bytes]),
      ContentType: 'image/png',
      ContentLength: bytes.length,
    })

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=0, must-revalidate'
    )
    expect(response.headers.get('vary')).toBeNull()
    expect(mockIsPublishedBlogImageReferenced).toHaveBeenCalledWith(VALID_KEY)
    expect(mockSend).toHaveBeenCalledTimes(1)
  })

  it('serves a published admin image without granting access by namespace alone', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockIsPublishedBlogImageReferenced.mockResolvedValue(true)
    mockSend.mockResolvedValue({
      Body: Readable.from([Buffer.from('published-admin-image')]),
      ContentType: 'image/png',
      ContentLength: 21,
    })

    const response = await GET(
      createRequest(`/api/files/${VALID_ADMIN_KEY}`),
      createContext('admin', 'admin-user-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(200)
    expect(mockIsPublishedBlogImageReferenced).toHaveBeenCalledWith(VALID_ADMIN_KEY)
  })

  it.each([
    ['draft, unattached or resident object', VALID_KEY, ['internal', 'owner-1', '1700000000000-bild.png']],
    ['admin object', VALID_ADMIN_KEY, ['admin', 'admin-user-1', '1700000000000-bild.png']],
  ])(
    'rejects an unauthenticated %s that is not published',
    async (_label, key, segments) => {
      mockGetInternalSession.mockResolvedValue(null)
      mockGetInternalOwner.mockResolvedValue(null)
      mockIsPublishedBlogImageReferenced.mockResolvedValue(false)

      const response = await GET(
        createRequest(`/api/files/${key}`),
        createContext(...segments)
      )

      expect(response.status).toBe(401)
      expect(mockIsPublishedBlogImageReferenced).toHaveBeenCalledWith(key)
      expect(mockSend).not.toHaveBeenCalled()
    }
  )

  it('fails closed when the public publication check throws', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockIsPublishedBlogImageReferenced.mockRejectedValue(new Error('db unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('never serves an unsafe stored content type', async () => {
    mockSend.mockResolvedValue({
      Body: Readable.from([Buffer.from('image-bytes')]),
      ContentType: 'text/html',
      ContentLength: 11,
    })

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')
  })

  it('allows an explicit Neon admin to read an admin object', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockGetSession.mockResolvedValue({ data: { user: { id: 'admin-user-1' } } })
    mockGetUserProfile.mockResolvedValue(adminProfile())
    mockSend.mockResolvedValue({
      Body: Readable.from([Buffer.from('admin-image')]),
      ContentType: 'image/png',
      ContentLength: 11,
    })

    const response = await GET(
      createRequest(`/api/files/${VALID_ADMIN_KEY}`),
      createContext('admin', 'admin-user-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(200)
    expect(mockSend).toHaveBeenCalledTimes(1)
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

    const response = await GET(
      createRequest(`/api/files/${VALID_ADMIN_KEY}`),
      createContext('admin', 'admin-user-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(401)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('returns a safe server error when both auth lookups fail unexpectedly', async () => {
    mockGetInternalSession.mockRejectedValue(new Error('missing COOKIE_SECRET'))
    mockGetSession.mockRejectedValue(new Error('missing NEON_AUTH config'))

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Interner Serverfehler' })
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('falls back to a valid resident session when the Neon admin lookup fails', async () => {
    mockGetSession.mockRejectedValue(new Error('missing NEON_AUTH config'))
    mockSend.mockResolvedValue({
      Body: Readable.from([Buffer.from('image-bytes')]),
      ContentType: 'image/png',
      ContentLength: 11,
    })

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(200)
    expect(mockSend).toHaveBeenCalledTimes(1)
  })

  it.each([
    [
      'encoded parent traversal',
      '/api/files/internal/%2e%2e/secret.png',
      ['internal', '..', 'secret.png'],
    ],
    [
      'double-encoded traversal',
      '/api/files/internal/%252e%252e/secret.png',
      ['internal', '%2e%2e', 'secret.png'],
    ],
    [
      'encoded slash in filename',
      '/api/files/internal/owner-1/..%2fsecret.png',
      ['internal', 'owner-1', '../secret.png'],
    ],
    [
      'key outside the internal namespace',
      '/api/files/other/owner-1/bild.png',
      ['other', 'owner-1', 'bild.png'],
    ],
    [
      'unsupported extension',
      '/api/files/internal/owner-1/bild.gif',
      ['internal', 'owner-1', 'bild.gif'],
    ],
  ])('rejects %s without calling S3', async (_label, pathname, key) => {
    const response = await GET(createRequest(pathname), createContext(...key))

    expect(response.status).toBe(400)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('returns 404 for a missing object', async () => {
    mockSend.mockRejectedValue(Object.assign(new Error('missing'), { name: 'NoSuchKey' }))

    const response = await GET(
      createRequest(`/api/files/${VALID_KEY}`),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(404)
  })
})

describe('DELETE /api/files/[...key]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetInternalSession.mockResolvedValue({ authenticated: true, sid: 'session-1' })
    mockGetInternalOwner.mockResolvedValue('owner-1')
    mockGetSession.mockResolvedValue({ data: null })
    mockGetUserProfile.mockResolvedValue(null)
    mockSend.mockResolvedValue({})
  })

  it('rejects unauthenticated deletes', async () => {
    mockGetInternalSession.mockResolvedValue(null)

    const response = await DELETE(
      createRequest(`/api/files/${VALID_KEY}`, 'DELETE'),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(401)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('rejects cross-origin deletes before authentication', async () => {
    const response = await DELETE(
      createRequest(`/api/files/${VALID_KEY}`, 'DELETE', {
        origin: 'https://evil.example.test',
      }),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(403)
    expect(mockGetInternalSession).not.toHaveBeenCalled()
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('refuses to delete objects outside the authenticated owner prefix', async () => {
    const response = await DELETE(
      createRequest('/api/files/internal/owner-2/bild.png', 'DELETE'),
      createContext('internal', 'owner-2', 'bild.png')
    )

    expect(response.status).toBe(403)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('deletes an object owned by the authenticated session', async () => {
    const response = await DELETE(
      createRequest(`/api/files/${VALID_KEY}`, 'DELETE'),
      createContext('internal', 'owner-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(204)
    expect(mockSend).toHaveBeenCalledTimes(1)

    const command = mockSend.mock.calls[0][0] as DeleteObjectCommand
    expect(command).toBeInstanceOf(DeleteObjectCommand)
    expect(command.input).toEqual({ Bucket: 'uploads', Key: VALID_KEY })
  })

  it('allows an explicit admin to delete an object in their own admin namespace', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockGetSession.mockResolvedValue({ data: { user: { id: 'admin-user-1' } } })
    mockGetUserProfile.mockResolvedValue(adminProfile())

    const response = await DELETE(
      createRequest(`/api/files/${VALID_ADMIN_KEY}`, 'DELETE'),
      createContext('admin', 'admin-user-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(204)

    const command = mockSend.mock.calls[0][0] as DeleteObjectCommand
    expect(command).toBeInstanceOf(DeleteObjectCommand)
    expect(command.input).toEqual({ Bucket: 'uploads', Key: VALID_ADMIN_KEY })
  })

  it('denies a superadmin deleting another user object without an explicit business need', async () => {
    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    mockGetSession.mockResolvedValue({ data: { user: { id: 'admin-user-1' } } })
    mockGetUserProfile.mockResolvedValue(adminProfile('superadmin'))

    const response = await DELETE(
      createRequest('/api/files/admin/other-user-1/1700000000000-bild.png', 'DELETE'),
      createContext('admin', 'other-user-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(403)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('does not let a resident delete an admin object', async () => {
    const response = await DELETE(
      createRequest(`/api/files/${VALID_ADMIN_KEY}`, 'DELETE'),
      createContext('admin', 'admin-user-1', '1700000000000-bild.png')
    )

    expect(response.status).toBe(403)
    expect(mockSend).not.toHaveBeenCalled()
  })

  it('rejects traversal keys before S3', async () => {
    const response = await DELETE(
      createRequest('/api/files/internal/owner-1/%2e%2e%2fsecret.png', 'DELETE'),
      createContext('internal', 'owner-1', '../secret.png')
    )

    expect(response.status).toBe(400)
    expect(mockSend).not.toHaveBeenCalled()
  })
})
