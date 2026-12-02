import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
}))

vi.mock('@/lib/db/pool', () => ({
  query: mockQuery,
}))

import { isPublishedBlogImageReferenced } from '@/lib/db/repositories/blog'

const KEY = 'internal/owner-1/1700000000000-bild.png'
const CANONICAL_PATH = `/api/files/${KEY}`
const SITE_URL = 'https://quartier.test'
const ORIGINAL_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL

function restoreSiteUrl() {
  if (ORIGINAL_SITE_URL === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = ORIGINAL_SITE_URL
  }
}

describe('isPublishedBlogImageReferenced', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = SITE_URL
    mockQuery.mockReset()
  })

  afterEach(() => {
    restoreSiteUrl()
  })

  it('queries published rows with a parameterized canonical path', async () => {
    mockQuery.mockResolvedValue({ rows: [{ image_url: CANONICAL_PATH }] })

    await expect(isPublishedBlogImageReferenced(KEY)).resolves.toBe(true)

    expect(mockQuery).toHaveBeenCalledTimes(1)
    const [sql, params] = mockQuery.mock.calls[0]
    expect(sql).toContain('published = TRUE')
    expect(sql).toContain('image_url = $1')
    expect(sql).toContain('image_url LIKE $2')
    expect(sql).not.toContain(KEY)
    expect(params).toEqual([CANONICAL_PATH, `${SITE_URL}${CANONICAL_PATH}%`])
  })

  it('accepts an already-stored absolute same-origin protected URL', async () => {
    mockQuery.mockResolvedValue({
      rows: [{ image_url: `${SITE_URL}${CANONICAL_PATH}?v=1` }],
    })

    await expect(isPublishedBlogImageReferenced(KEY)).resolves.toBe(true)
  })

  it('rejects a foreign absolute URL that points at the same protected path', async () => {
    mockQuery.mockResolvedValue({
      rows: [{ image_url: `https://foreign.example${CANONICAL_PATH}` }],
    })

    await expect(isPublishedBlogImageReferenced(KEY)).resolves.toBe(false)
  })

  it('rejects a non-HTTPS same-origin legacy URL', async () => {
    mockQuery.mockResolvedValue({
      rows: [{ image_url: `http://quartier.test${CANONICAL_PATH}` }],
    })

    await expect(isPublishedBlogImageReferenced(KEY)).resolves.toBe(false)
  })

  it('rejects a different key even if a query result slips through', async () => {
    mockQuery.mockResolvedValue({
      rows: [{ image_url: '/api/files/internal/owner-1/other.png' }],
    })

    await expect(isPublishedBlogImageReferenced(KEY)).resolves.toBe(false)
  })

  it('rejects unsafe keys without querying the database', async () => {
    await expect(
      isPublishedBlogImageReferenced('internal/../1700000000000-bild.png'),
    ).resolves.toBe(false)

    expect(mockQuery).not.toHaveBeenCalled()
  })

  it('propagates database failures so callers can fail closed', async () => {
    mockQuery.mockRejectedValue(new Error('db unavailable'))

    await expect(isPublishedBlogImageReferenced(KEY)).rejects.toThrow('db unavailable')
  })
})
