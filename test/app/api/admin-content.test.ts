import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createJsonRequest } from '@/test/support'
import type { UserProfileRow } from '@/lib/db/types'

const mocks = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
  },
  getUserProfile: vi.fn(),
  listBlogPosts: vi.fn(),
  getBlogPostById: vi.fn(),
  isBlogSlugTaken: vi.fn(),
  createBlogPost: vi.fn(),
  listEvents: vi.fn(),
  getEventById: vi.fn(),
  createEvent: vi.fn(),
  listPosts: vi.fn(),
  getPostById: vi.fn(),
  listTrades: vi.fn(),
  getTradeById: vi.fn(),
  listLendItems: vi.fn(),
  getLendItemById: vi.fn(),
  createLendItem: vi.fn(),
  adminUpdateBlogPost: vi.fn(),
  adminDeleteBlogPost: vi.fn(),
  adminUpdateEvent: vi.fn(),
  adminDeleteEvent: vi.fn(),
  adminUpdatePost: vi.fn(),
  adminDeletePost: vi.fn(),
  adminUpdateTrade: vi.fn(),
  adminDeleteTrade: vi.fn(),
  adminUpdateLendItem: vi.fn(),
  adminDeleteLendItem: vi.fn(),
}))

vi.mock('@/lib/auth/neon', () => ({ auth: mocks.auth }))
vi.mock('@/lib/db/repositories/users', () => ({ getUserProfile: mocks.getUserProfile }))
vi.mock('@/lib/db/repositories/blog', () => ({
  listBlogPosts: mocks.listBlogPosts,
  getBlogPostById: mocks.getBlogPostById,
  isBlogSlugTaken: mocks.isBlogSlugTaken,
  createBlogPost: mocks.createBlogPost,
}))
vi.mock('@/lib/db/repositories/events', () => ({
  listEvents: mocks.listEvents,
  getEventById: mocks.getEventById,
  createEvent: mocks.createEvent,
}))
vi.mock('@/lib/db/repositories/posts', () => ({
  listPosts: mocks.listPosts,
  getPostById: mocks.getPostById,
}))
vi.mock('@/lib/db/repositories/trades', () => ({
  SKILL_TYPES: ['skill-angebot', 'skill-gesuch'],
  listTrades: mocks.listTrades,
  getTradeById: mocks.getTradeById,
}))
vi.mock('@/lib/db/repositories/lend', () => ({
  listLendItems: mocks.listLendItems,
  getLendItemById: mocks.getLendItemById,
  createLendItem: mocks.createLendItem,
}))
vi.mock('@/app/api/admin/_shared/adminContentRepository', () => ({
  adminUpdateBlogPost: mocks.adminUpdateBlogPost,
  adminDeleteBlogPost: mocks.adminDeleteBlogPost,
  adminUpdateEvent: mocks.adminUpdateEvent,
  adminDeleteEvent: mocks.adminDeleteEvent,
  adminUpdatePost: mocks.adminUpdatePost,
  adminDeletePost: mocks.adminDeletePost,
  adminUpdateTrade: mocks.adminUpdateTrade,
  adminDeleteTrade: mocks.adminDeleteTrade,
  adminUpdateLendItem: mocks.adminUpdateLendItem,
  adminDeleteLendItem: mocks.adminDeleteLendItem,
}))

import { GET as getBlog, POST as createBlog } from '@/app/api/admin/content/blog/route'
import { PATCH as patchBlog } from '@/app/api/admin/content/blog/[id]/route'
import { GET as getEvents, POST as createEventRoute } from '@/app/api/admin/content/events/route'
import { PATCH as patchEvent } from '@/app/api/admin/content/events/[id]/route'
import { GET as getPosts } from '@/app/api/admin/content/posts/route'
import { PATCH as patchPost } from '@/app/api/admin/content/posts/[id]/route'
import { GET as getSkills } from '@/app/api/admin/content/skills/route'
import { PATCH as patchSkill } from '@/app/api/admin/content/skills/[id]/route'
import { GET as getLend, POST as createLend } from '@/app/api/admin/content/lend/route'
import { PATCH as patchLend } from '@/app/api/admin/content/lend/[id]/route'
import { GET as getSession } from '@/app/api/admin/content/session/route'

const ID = '11111111-1111-4111-8111-111111111111'

function profile(
  role: UserProfileRow['role'],
  community: UserProfileRow['community'],
): UserProfileRow {
  return {
    id: 'admin-1',
    role,
    community,
    display_name: null,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  }
}

async function loginAs(role: UserProfileRow['role'], community: UserProfileRow['community']) {
  mocks.auth.getSession.mockResolvedValue({ data: { user: { id: 'admin-1' } } })
  mocks.getUserProfile.mockResolvedValue(profile(role, community))
}

function blogRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    title: 'Titel',
    slug: 'titel',
    content: 'Inhalt',
    excerpt: null,
    image_url: null,
    published: false,
    published_at: null,
    community: 'wogenau',
    created_by: 'admin-1',
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  }
}

function eventRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    title: 'Event',
    description: null,
    location: null,
    starts_at: new Date('2026-06-01T10:00:00Z'),
    ends_at: null,
    community: 'wogenau',
    created_by: 'admin-1',
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  }
}

function postRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    title: 'Eintrag',
    description: 'Beschreibung',
    type: 'angebot',
    category: 'Gegenstände',
    offer: null,
    seek: null,
    image_url: null,
    community: 'wogenau',
    contact_name: 'Max',
    contact_info: 'max@example.test',
    expires_at: new Date('2026-06-01T10:00:00Z'),
    created_by: null,
    creator_session_id: null,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  }
}

function tradeRow(overrides: Record<string, unknown> = {}) {
  return {
    ...postRow(),
    type: 'skill-angebot',
    category: undefined,
    ...overrides,
  }
}

function lendRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ID,
    name: 'Bohrmaschine',
    description: null,
    category: 'werkzeug',
    image_url: null,
    community: 'wogenau',
    available: true,
    contact: null,
    created_by: 'admin-1',
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  }
}

function context(id = ID) {
  return { params: Promise.resolve({ id }) }
}

function request(url: string, method = 'GET', body?: unknown) {
  if (body === undefined) {
    return new NextRequest(url, { method })
  }

  return createJsonRequest(url, body, { method })
}

beforeEach(() => {
  mocks.auth.getSession.mockReset()
  mocks.getUserProfile.mockReset()
  mocks.listBlogPosts.mockReset()
  mocks.getBlogPostById.mockReset()
  mocks.isBlogSlugTaken.mockReset()
  mocks.createBlogPost.mockReset()
  mocks.listEvents.mockReset()
  mocks.getEventById.mockReset()
  mocks.createEvent.mockReset()
  mocks.listPosts.mockReset()
  mocks.getPostById.mockReset()
  mocks.listTrades.mockReset()
  mocks.getTradeById.mockReset()
  mocks.listLendItems.mockReset()
  mocks.getLendItemById.mockReset()
  mocks.createLendItem.mockReset()
  mocks.adminUpdateBlogPost.mockReset()
  mocks.adminDeleteBlogPost.mockReset()
  mocks.adminUpdateEvent.mockReset()
  mocks.adminDeleteEvent.mockReset()
  mocks.adminUpdatePost.mockReset()
  mocks.adminDeletePost.mockReset()
  mocks.adminUpdateTrade.mockReset()
  mocks.adminDeleteTrade.mockReset()
  mocks.adminUpdateLendItem.mockReset()
  mocks.adminDeleteLendItem.mockReset()
})

describe('admin content api authentication', () => {
  it('returns 401 without a session and never reads a profile', async () => {
    mocks.auth.getSession.mockResolvedValue({ data: { user: null } })

    const responses = [
      await getSession(),
      await getBlog(request('https://quartier.test/api/admin/content/blog')),
      await getEvents(request('https://quartier.test/api/admin/content/events')),
      await getPosts(request('https://quartier.test/api/admin/content/posts')),
      await getSkills(request('https://quartier.test/api/admin/content/skills')),
      await getLend(request('https://quartier.test/api/admin/content/lend')),
    ]

    for (const response of responses) {
      expect(response.status).toBe(401)
      await expect(response.json()).resolves.toEqual({ error: 'Nicht autorisiert' })
    }

    expect(mocks.getUserProfile).not.toHaveBeenCalled()
  })

  it('returns 403 for a session without an explicit admin role', async () => {
    mocks.auth.getSession.mockResolvedValue({ data: { user: { id: 'admin-1' } } })
    mocks.getUserProfile.mockResolvedValue(profile('resident', 'wogenau'))

    const response = await getSession()

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Keine Berechtigung' })
  })

  it('returns the server-side session scope', async () => {
    await loginAs('superadmin', null)

    const response = await getSession()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      role: 'superadmin',
      community: null,
      isCommunityAdmin: false,
      isSuperadmin: true,
    })
  })
})

describe('community scoping', () => {
  it('forcibly scopes community admins to their own community', async () => {
    await loginAs('community_admin', 'wogenau')
    mocks.listBlogPosts.mockResolvedValue([])

    const rejected = await getBlog(
      request('https://quartier.test/api/admin/content/blog?community=wagnisshare'),
    )

    expect(rejected.status).toBe(403)
    expect(mocks.listBlogPosts).not.toHaveBeenCalled()

    const forced = await getBlog(request('https://quartier.test/api/admin/content/blog'))

    expect(forced.status).toBe(200)
    expect(mocks.listBlogPosts).toHaveBeenCalledWith({ community: 'wogenau', limit: 100 })
  })

  it('rejects an update of a row owned by another community', async () => {
    await loginAs('community_admin', 'wogenau')
    mocks.getPostById.mockResolvedValue(postRow({ community: 'wagnisshare' }))

    const response = await patchPost(
      request(`https://quartier.test/api/admin/content/posts/${ID}`, 'PATCH', {
        title: 'Neu',
      }),
      context(),
    )

    expect(response.status).toBe(403)
    expect(mocks.adminUpdatePost).not.toHaveBeenCalled()
  })

  it('allows a superadmin to select any valid community and rejects invalid ones', async () => {
    await loginAs('superadmin', null)
    mocks.listEvents.mockResolvedValue([])

    const response = await getEvents(
      request('https://quartier.test/api/admin/content/events?community=wagnisshare'),
    )

    expect(response.status).toBe(200)
    expect(mocks.listEvents).toHaveBeenCalledWith({
      community: 'wagnisshare',
      limit: 100,
    })

    const invalid = await getEvents(
      request('https://quartier.test/api/admin/content/events?community=evil'),
    )

    expect(invalid.status).toBe(400)
  })

  it('lets a superadmin move a blog post to another valid community', async () => {
    await loginAs('superadmin', null)
    mocks.getBlogPostById.mockResolvedValue(blogRow({ community: 'wogenau' }))
    mocks.isBlogSlugTaken.mockResolvedValue(false)
    mocks.adminUpdateBlogPost.mockResolvedValue(
      blogRow({ community: 'wagnisshare', title: 'Neu' }),
    )

    const response = await patchBlog(
      request(`https://quartier.test/api/admin/content/blog/${ID}`, 'PATCH', {
        title: 'Neu',
        community: 'wagnisshare',
      }),
      context(),
    )

    expect(response.status).toBe(200)
    expect(mocks.adminUpdateBlogPost).toHaveBeenCalledWith(
      ID,
      null,
      expect.objectContaining({
        title: 'Neu',
        slug: 'neu',
        community: 'wagnisshare',
      }),
    )
  })
})

describe('validation', () => {
  it('rejects a blog create without a title', async () => {
    await loginAs('community_admin', 'wogenau')

    const response = await createBlog(
      request('https://quartier.test/api/admin/content/blog', 'POST', {
        content: 'Inhalt',
      }),
    )

    expect(response.status).toBe(400)
    expect(mocks.createBlogPost).not.toHaveBeenCalled()
  })

  it('rejects a foreign absolute protected blog image URL', async () => {
    await loginAs('community_admin', 'wogenau')

    const response = await createBlog(
      request('https://quartier.test/api/admin/content/blog', 'POST', {
        title: 'Titel',
        content: 'Inhalt',
        image_url:
          'https://foreign.example.test/api/files/admin/admin-1/1700000000000-bild.png',
      }),
    )

    expect(response.status).toBe(400)
    expect(mocks.createBlogPost).not.toHaveBeenCalled()
  })

  it('accepts a same-origin legacy absolute protected blog image URL', async () => {
    const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
    process.env.NEXT_PUBLIC_SITE_URL = 'https://quartier.test'

    try {
      await loginAs('community_admin', 'wogenau')
      const imageUrl =
        'https://quartier.test/api/files/admin/admin-1/1700000000000-bild.png'
      mocks.isBlogSlugTaken.mockResolvedValue(false)
      mocks.createBlogPost.mockResolvedValue(blogRow({ image_url: imageUrl }))

      const response = await createBlog(
        request('https://quartier.test/api/admin/content/blog', 'POST', {
          title: 'Titel',
          content: 'Inhalt',
          image_url: imageUrl,
        }),
      )

      expect(response.status).toBe(201)
      expect(mocks.createBlogPost).toHaveBeenCalledWith(
        expect.objectContaining({ image_url: imageUrl }),
      )
    } finally {
      if (originalSiteUrl === undefined) {
        delete process.env.NEXT_PUBLIC_SITE_URL
      } else {
        process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl
      }
    }
  })

  it('rejects an invalid event time range', async () => {
    await loginAs('community_admin', 'wogenau')

    const response = await createEventRoute(
      request('https://quartier.test/api/admin/content/events', 'POST', {
        title: 'Event',
        starts_at: '2026-06-01T12:00:00.000Z',
        ends_at: '2026-06-01T10:00:00.000Z',
      }),
    )

    expect(response.status).toBe(400)
    expect(mocks.createEvent).not.toHaveBeenCalled()
  })

  it('rejects an invalid skill type filter', async () => {
    await loginAs('superadmin', null)

    const response = await getSkills(
      request('https://quartier.test/api/admin/content/skills?type=tausch'),
    )

    expect(response.status).toBe(400)
    expect(mocks.listTrades).not.toHaveBeenCalled()
  })
})

describe('mutations', () => {
  it('toggles lend availability through the admin API', async () => {
    await loginAs('community_admin', 'wogenau')
    mocks.getLendItemById.mockResolvedValue(lendRow())
    mocks.adminUpdateLendItem.mockResolvedValue(lendRow({ available: false }))

    const response = await patchLend(
      request(`https://quartier.test/api/admin/content/lend/${ID}`, 'PATCH', {
        available: false,
      }),
      context(),
    )

    expect(response.status).toBe(200)
    expect(mocks.adminUpdateLendItem).toHaveBeenCalledWith(ID, 'wogenau', {
      available: false,
    })
  })

  it('normalizes skill offer/seek fields by type', async () => {
    await loginAs('community_admin', 'wogenau')
    mocks.getTradeById.mockResolvedValue(tradeRow({ type: 'skill-gesuch' }))
    mocks.adminUpdateTrade.mockResolvedValue(
      tradeRow({ type: 'skill-angebot', offer: 'Hilfe', seek: null }),
    )

    const response = await patchSkill(
      request(`https://quartier.test/api/admin/content/skills/${ID}`, 'PATCH', {
        type: 'skill-angebot',
        offer: 'Hilfe',
        seek: 'Alt',
      }),
      context(),
    )

    expect(response.status).toBe(200)
    expect(mocks.adminUpdateTrade).toHaveBeenCalledWith(
      ID,
      'wogenau',
      expect.objectContaining({ type: 'skill-angebot', offer: 'Hilfe', seek: null }),
    )
  })
})

describe('safe errors', () => {
  it('does not leak database details', async () => {
    await loginAs('community_admin', 'wogenau')
    mocks.listPosts.mockRejectedValue(new Error('relation "posts" does not exist'))
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await getPosts(
      request('https://quartier.test/api/admin/content/posts'),
    )
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body).toEqual({ error: 'Einträge konnten nicht geladen werden' })
    expect(JSON.stringify(body)).not.toContain('relation')
    expect(JSON.stringify(body)).not.toContain('posts')
    expect(consoleError).toHaveBeenCalled()
  })
})
