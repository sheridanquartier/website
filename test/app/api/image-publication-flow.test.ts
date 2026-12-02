import { Readable } from 'node:stream'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'

const {
  mockSend,
  mockGetInternalSession,
  mockGetInternalOwner,
  mockGetSession,
  mockGetUserProfile,
  mockIsPublishedBlogImageReferenced,
  mockCreatePost,
  mockCreateTrade,
} = vi.hoisted(() => ({
  mockSend: vi.fn(),
  mockGetInternalSession: vi.fn(),
  mockGetInternalOwner: vi.fn(),
  mockGetSession: vi.fn(),
  mockGetUserProfile: vi.fn(),
  mockIsPublishedBlogImageReferenced: vi.fn(),
  mockCreatePost: vi.fn(),
  mockCreateTrade: vi.fn(),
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

vi.mock('@/lib/db/repositories/posts', () => ({
  createPost: mockCreatePost,
  listActivePosts: vi.fn(),
}))

vi.mock('@/lib/db/repositories/trades', () => ({
  createTrade: mockCreateTrade,
  listActiveSkills: vi.fn(),
}))

vi.mock('@/lib/storage/client', () => ({
  getS3Client: () => ({ send: mockSend }),
}))

import { POST as uploadImage } from '@/app/api/intern/upload-image/route'
import { GET as getFile } from '@/app/api/files/[...key]/route'
import { POST as createPostRoute } from '@/app/api/intern/posts/route'
import { POST as createTradeRoute } from '@/app/api/intern/trades/route'
import { validatePostPayload, validateTradePayload } from '@/lib/security/internalContent'
import { createJsonRequest } from '@/test/support'

const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
)

const publishedImageUrls: string[] = []

function canonicalKey(url: string): string | null {
  try {
    const path = new URL(url, 'https://internal.invalid').pathname
    return path.startsWith('/api/files/') ? path.slice('/api/files/'.length) : null
  } catch {
    return null
  }
}

function createUploadRequest() {
  const formData = new FormData()
  formData.append('file', new File([PNG_BYTES], 'bild.png', { type: 'image/png' }))

  return new NextRequest('https://quartier.test/api/intern/upload-image', {
    method: 'POST',
    body: formData,
  })
}

function fileContext(key: string) {
  return { params: Promise.resolve({ key: key.split('/') }) }
}

describe('upload -> persist -> public render', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    publishedImageUrls.length = 0
    mockGetInternalSession.mockResolvedValue({ authenticated: true, sid: 'session-1' })
    mockGetInternalOwner.mockResolvedValue('owner-1')
    mockGetSession.mockResolvedValue({ data: null })
    mockGetUserProfile.mockResolvedValue(null)
    mockCreatePost.mockReset()
    mockCreateTrade.mockReset()
    mockIsPublishedBlogImageReferenced.mockImplementation(async (key: string) =>
      publishedImageUrls.some((url) => canonicalKey(url) === key)
    )
    mockSend.mockImplementation(async (command: unknown) => {
      if (command instanceof PutObjectCommand) {
        return {}
      }

      if (command instanceof GetObjectCommand) {
        return {
          Body: Readable.from([PNG_BYTES]),
          ContentType: 'image/png',
          ContentLength: PNG_BYTES.length,
        }
      }

      throw new Error('unexpected S3 command')
    })
  })

  it('persists a relative upload URL and serves the exact published key without a session', async () => {
    const uploadResponse = await uploadImage(createUploadRequest())

    expect(uploadResponse.status).toBe(200)
    const payload = (await uploadResponse.json()) as { url: string; publicUrl: string }
    expect(payload.url).toMatch(/^\/api\/files\/internal\/owner-1\/\d+-bild\.png$/)
    expect(payload.publicUrl).toBe(payload.url)

    // Simulate the admin blog save that persists this image_url.
    publishedImageUrls.push(payload.url)

    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)

    const fileResponse = await getFile(
      new NextRequest(`https://quartier.test${payload.url}`),
      fileContext(canonicalKey(payload.url) as string)
    )

    expect(fileResponse.status).toBe(200)
    expect(fileResponse.headers.get('content-type')).toBe('image/png')
    expect(fileResponse.headers.get('cache-control')).toBe(
      'public, max-age=0, must-revalidate'
    )

    const putCommands = mockSend.mock.calls
      .map(([command]) => command)
      .filter((command) => command instanceof PutObjectCommand)
    expect(putCommands).toHaveLength(1)
  })

  it('immediately revokes public access when the blog row no longer references the image', async () => {
    const uploadResponse = await uploadImage(createUploadRequest())
    const payload = (await uploadResponse.json()) as { url: string }

    mockGetInternalSession.mockResolvedValue(null)
    mockGetInternalOwner.mockResolvedValue(null)
    const key = canonicalKey(payload.url) as string

    const beforeUnpublish = await getFile(
      new NextRequest(`https://quartier.test${payload.url}`),
      fileContext(key)
    )
    expect(beforeUnpublish.status).toBe(401)

    publishedImageUrls.push(payload.url)

    const afterPublish = await getFile(
      new NextRequest(`https://quartier.test${payload.url}`),
      fileContext(key)
    )
    expect(afterPublish.status).toBe(200)

    publishedImageUrls.length = 0

    const afterUnpublish = await getFile(
      new NextRequest(`https://quartier.test${payload.url}`),
      fileContext(key)
    )
    expect(afterUnpublish.status).toBe(401)
  })

  it('accepts the real upload URL in resident post and trade validation and creation', async () => {
    const uploadResponse = await uploadImage(createUploadRequest())
    expect(uploadResponse.status).toBe(200)

    const { url } = (await uploadResponse.json()) as { url: string }
    expect(url).toMatch(/^\/api\/files\/internal\/owner-1\/\d+-bild\.png$/)

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    const postPayload = {
      title: 'Werkzeug verleihen',
      description: 'Bohraufsatz verfügbar',
      type: 'angebot',
      category: 'Gegenstände',
      offer: null,
      seek: null,
      community: 'wogenau',
      contact_name: 'Mia',
      contact_info: 'mia@example.test',
      expires_at: expiresAt,
      image_url: url,
    }

    const postValidation = validatePostPayload(postPayload)
    expect(postValidation.success).toBe(true)
    if (postValidation.success) {
      expect(postValidation.data.image_url).toBe(url)
    }

    mockCreatePost.mockResolvedValue({ id: 'post-1' })
    const postResponse = await createPostRoute(
      createJsonRequest('https://quartier.test/api/intern/posts', postPayload)
    )

    expect(postResponse.status).toBe(200)
    expect(mockCreatePost).toHaveBeenCalledWith(
      expect.objectContaining({ image_url: url, creator_session_id: 'owner-1' })
    )

    const tradePayload = {
      title: 'Tragehilfe',
      description: 'Kann beim Umzug helfen',
      type: 'skill-angebot',
      offer: 'Zwei kräftige Arme',
      seek: null,
      community: 'sheridan-junia',
      contact_name: 'Sam',
      contact_info: 'sam@example.test',
      expires_at: expiresAt,
      image_url: url,
    }

    const tradeValidation = validateTradePayload(tradePayload)
    expect(tradeValidation.success).toBe(true)
    if (tradeValidation.success) {
      expect(tradeValidation.data.image_url).toBe(url)
    }

    mockCreateTrade.mockResolvedValue({ id: 'trade-1' })
    const tradeResponse = await createTradeRoute(
      createJsonRequest('https://quartier.test/api/intern/trades', tradePayload)
    )

    expect(tradeResponse.status).toBe(200)
    expect(mockCreateTrade).toHaveBeenCalledWith(
      expect.objectContaining({ image_url: url, creator_session_id: 'owner-1' })
    )
  })
})
