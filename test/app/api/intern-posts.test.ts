import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/intern/posts/route'
import { PATCH, DELETE } from '@/app/api/intern/posts/[id]/route'
import { getInternalOwner, getInternalSession } from '@/lib/auth/internal'
import {
  createPost,
  deletePost,
  getPostById,
  listActivePosts,
  updatePost,
} from '@/lib/db/repositories/posts'
import type { PostRow } from '@/lib/db/types'
import { createJsonRequest } from '@/test/support'

vi.mock('@/lib/auth/internal', () => ({
  getInternalSession: vi.fn(),
  getInternalOwner: vi.fn(),
}))

vi.mock('@/lib/db/repositories/posts', () => ({
  listActivePosts: vi.fn(),
  getPostById: vi.fn(),
  createPost: vi.fn(),
  updatePost: vi.fn(),
  deletePost: vi.fn(),
}))

function authenticatedSession() {
  vi.mocked(getInternalSession).mockResolvedValue({ authenticated: true, sid: 'sid-1' } as never)
}

function signedInOwner(ownerId = 'owner-1') {
  authenticatedSession()
  vi.mocked(getInternalOwner).mockResolvedValue(ownerId)
}

function makePostRow(overrides: Partial<PostRow> = {}): PostRow {
  return {
    id: 'post-1',
    title: 'Werkzeug verleihen',
    description: 'Bohraufsatz verfügbar',
    type: 'angebot',
    category: 'Gegenstände',
    offer: null,
    seek: null,
    image_url: null,
    community: 'wogenau',
    contact_name: 'Mia',
    contact_info: 'maria@example.test',
    expires_at: new Date('2030-01-01T10:00:00.000Z'),
    created_by: null,
    creator_session_id: 'owner-1',
    created_at: new Date('2029-12-01T10:00:00.000Z'),
    updated_at: new Date('2029-12-01T10:00:00.000Z'),
    ...overrides,
  }
}

function validPostPayload() {
  return {
    title: 'Werkzeug verleihen',
    description: 'Bohraufsatz verfügbar',
    type: 'angebot',
    category: 'Gegenstände',
    offer: null,
    seek: null,
    community: 'wogenau',
    contact_name: 'Mia',
    contact_info: 'maria@example.test',
    expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    image_url: null,
  }
}

describe('internal posts api', () => {
  afterEach(() => {
    vi.mocked(getInternalSession).mockReset()
    vi.mocked(getInternalOwner).mockReset()
    vi.mocked(listActivePosts).mockReset()
    vi.mocked(getPostById).mockReset()
    vi.mocked(createPost).mockReset()
    vi.mocked(updatePost).mockReset()
    vi.mocked(deletePost).mockReset()
  })

  it('requires an internal session for GET', async () => {
    vi.mocked(getInternalSession).mockResolvedValue(null)

    const response = await GET(new NextRequest('https://quartier.test/api/intern/posts'))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Nicht autorisiert' })
    expect(listActivePosts).not.toHaveBeenCalled()
  })

  it('preserves type and community filters and returns client-safe rows', async () => {
    const row = makePostRow()
    vi.mocked(listActivePosts).mockResolvedValue([row])
    authenticatedSession()

    const response = await GET(
      new NextRequest('https://quartier.test/api/intern/posts?type=angebot&community=wogenau'),
    )

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toHaveLength(1)
    expect(body[0]).toMatchObject({
      id: 'post-1',
      type: 'angebot',
      community: 'wogenau',
      expires_at: '2030-01-01T10:00:00.000Z',
      created_at: '2029-12-01T10:00:00.000Z',
    })
    expect(body[0]).not.toHaveProperty('creator_session_id')
    expect(listActivePosts).toHaveBeenCalledWith(
      expect.objectContaining({
        limit: 100,
        offset: 0,
        type: 'angebot',
        community: 'wogenau',
      }),
    )
  })

  it('does not apply filters for the alle sentinel', async () => {
    vi.mocked(listActivePosts).mockResolvedValue([])
    authenticatedSession()

    const response = await GET(
      new NextRequest('https://quartier.test/api/intern/posts?type=alle&community=alle'),
    )

    expect(response.status).toBe(200)
    expect(listActivePosts).toHaveBeenCalledWith(
      expect.objectContaining({ type: undefined, community: undefined }),
    )
  })

  it.each([
    ['type', 'type=evil', 'Typ ist ungültig'],
    ['community', 'community=evil', 'Gemeinschaft ist ungültig'],
  ])('rejects an invalid %s filter', async (_label, query, error) => {
    authenticatedSession()

    const response = await GET(
      new NextRequest(`https://quartier.test/api/intern/posts?${query}`),
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error })
    expect(listActivePosts).not.toHaveBeenCalled()
  })

  it('does not leak raw database errors', async () => {
    vi.mocked(listActivePosts).mockRejectedValue(
      new Error('relation "posts" does not exist (42P01)'),
    )
    authenticatedSession()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await GET(new NextRequest('https://quartier.test/api/intern/posts'))
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body).toEqual({ error: 'Einträge konnten nicht geladen werden' })
    expect(JSON.stringify(body)).not.toContain('does not exist')
    expect(JSON.stringify(body)).not.toContain('42P01')
    expect(consoleError).toHaveBeenCalled()
  })

  it('rejects unauthenticated writes', async () => {
    vi.mocked(getInternalSession).mockResolvedValue(null)
    vi.mocked(getInternalOwner).mockResolvedValue(null)

    const response = await POST(
      createJsonRequest('https://quartier.test/api/intern/posts', validPostPayload()),
    )

    expect(response.status).toBe(401)
    expect(createPost).not.toHaveBeenCalled()
  })

  it('binds created posts to the current owner id', async () => {
    vi.mocked(createPost).mockResolvedValue(makePostRow())
    signedInOwner('owner-1')

    const response = await POST(
      createJsonRequest('https://quartier.test/api/intern/posts', validPostPayload()),
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ id: 'post-1' })
    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({
        creator_session_id: 'owner-1',
        title: 'Werkzeug verleihen',
        community: 'wogenau',
      }),
    )
  })

  it('returns a generic error when creating a post fails', async () => {
    vi.mocked(createPost).mockRejectedValue(new Error('insert failed'))
    signedInOwner('owner-1')
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await POST(
      createJsonRequest('https://quartier.test/api/intern/posts', validPostPayload()),
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Eintrag konnte nicht gespeichert werden',
    })
  })

  it('blocks updates from a different owner', async () => {
    vi.mocked(getPostById).mockResolvedValue(makePostRow({ creator_session_id: 'owner-1' }))
    signedInOwner('owner-2')

    const response = await PATCH(
      createJsonRequest(
        'https://quartier.test/api/intern/posts/post-1',
        validPostPayload(),
        { method: 'PATCH' },
      ),
      { params: Promise.resolve({ id: 'post-1' }) },
    )

    expect(response.status).toBe(403)
    expect(updatePost).not.toHaveBeenCalled()
  })

  it('returns 404 for a missing post update', async () => {
    vi.mocked(getPostById).mockResolvedValue(null)
    signedInOwner('owner-1')

    const response = await PATCH(
      createJsonRequest(
        'https://quartier.test/api/intern/posts/post-1',
        validPostPayload(),
        { method: 'PATCH' },
      ),
      { params: Promise.resolve({ id: 'post-1' }) },
    )

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ error: 'Eintrag nicht gefunden' })
    expect(updatePost).not.toHaveBeenCalled()
  })

  it('updates owned posts', async () => {
    vi.mocked(getPostById).mockResolvedValue(makePostRow({ creator_session_id: 'owner-1' }))
    vi.mocked(updatePost).mockResolvedValue(makePostRow())
    signedInOwner('owner-1')

    const response = await PATCH(
      createJsonRequest(
        'https://quartier.test/api/intern/posts/post-1',
        validPostPayload(),
        { method: 'PATCH' },
      ),
      { params: Promise.resolve({ id: 'post-1' }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
    expect(updatePost).toHaveBeenCalledWith(
      'post-1',
      'owner-1',
      expect.objectContaining({ title: 'Werkzeug verleihen' }),
    )
  })

  it('deletes owned posts', async () => {
    vi.mocked(getPostById).mockResolvedValue(makePostRow({ creator_session_id: 'owner-1' }))
    vi.mocked(deletePost).mockResolvedValue(true)
    signedInOwner('owner-1')

    const response = await DELETE(
      new NextRequest('https://quartier.test/api/intern/posts/post-1'),
      { params: Promise.resolve({ id: 'post-1' }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
    expect(deletePost).toHaveBeenCalledWith('post-1', 'owner-1')
  })

  it('returns 404 when deleting a missing post', async () => {
    vi.mocked(getPostById).mockResolvedValue(null)
    signedInOwner('owner-1')

    const response = await DELETE(
      new NextRequest('https://quartier.test/api/intern/posts/post-1'),
      { params: Promise.resolve({ id: 'post-1' }) },
    )

    expect(response.status).toBe(404)
    expect(deletePost).not.toHaveBeenCalled()
  })
})
