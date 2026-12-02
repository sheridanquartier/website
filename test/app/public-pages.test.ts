import { isValidElement, type ReactElement, type ReactNode } from 'react'
import Image from 'next/image'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HomePage from '@/app/page'
import NeuigkeitenPage from '@/app/neuigkeiten/page'
import BlogPostPage, {
  generateMetadata,
} from '@/app/neuigkeiten/[slug]/page'
import type { BlogPostRow } from '@/lib/db/types'

const blogRepo = vi.hoisted(() => ({
  listPublishedBlogPosts: vi.fn(),
  getPublishedBlogPostBySlug: vi.fn(),
}))

const navigation = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error('NOT_FOUND')
  }),
}))

const authCookies = vi.hoisted(() => ({
  verifyCookie: vi.fn(async () => null),
}))

const nextHeaders = vi.hoisted(() => ({
  cookies: vi.fn(async () => ({
    get: vi.fn(() => undefined),
  })),
}))

vi.mock('@/lib/db/repositories/blog', () => blogRepo)
vi.mock('next/navigation', () => navigation)
vi.mock('@/lib/auth/cookies', () => authCookies)
vi.mock('next/headers', () => nextHeaders)

function collectText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return ''
  }

  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }

  if (Array.isArray(node)) {
    return node.map(collectText).join(' ')
  }

  if (isValidElement(node)) {
    return collectText((node.props as { children?: ReactNode }).children)
  }

  return ''
}

type ImageElement = ReactElement<{ src?: string; unoptimized?: boolean }>

function collectImageElements(node: ReactNode, found: ImageElement[] = []): ImageElement[] {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return found
  }

  if (Array.isArray(node)) {
    for (const child of node) {
      collectImageElements(child, found)
    }

    return found
  }

  if (!isValidElement(node)) {
    return found
  }

  if (node.type === Image) {
    found.push(node as ImageElement)
  }

  collectImageElements((node.props as { children?: ReactNode }).children, found)

  return found
}

function makeBlogRow(overrides: Partial<BlogPostRow> = {}): BlogPostRow {
  return {
    id: 'blog-1',
    title: 'Quartierfest im Hof',
    slug: 'quartierfest-im-hof',
    content: 'Ein gemeinsames Fest für alle Nachbarschaften.',
    excerpt: 'Ein Fest für die ganze Nachbarschaft.',
    image_url: null,
    published: true,
    published_at: new Date('2024-03-15T10:00:00.000Z'),
    community: 'wagnisshare',
    created_by: 'admin-1',
    created_at: new Date('2024-03-14T10:00:00.000Z'),
    updated_at: new Date('2024-03-15T10:00:00.000Z'),
    ...overrides,
  }
}

describe('public content pages', () => {
  afterEach(() => {
    blogRepo.listPublishedBlogPosts.mockReset()
    blogRepo.getPublishedBlogPostBySlug.mockReset()
  })

  it('renders the homepage empty state when the blog repository fails', async () => {
    blogRepo.listPublishedBlogPosts.mockRejectedValue(new Error('db unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const tree = await HomePage()

    expect(collectText(tree)).toContain('Aktuell sind keine Beiträge veröffentlicht.')
    expect(blogRepo.listPublishedBlogPosts).toHaveBeenCalledWith({ limit: 3 })
  })

  it('renders the news list empty state and keeps a safe fallback on repository errors', async () => {
    blogRepo.listPublishedBlogPosts.mockRejectedValue(new Error('db unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const tree = await NeuigkeitenPage()

    expect(collectText(tree)).toContain('Noch keine Beiträge')
    expect(blogRepo.listPublishedBlogPosts).toHaveBeenCalledWith({ limit: 100, offset: 0 })
  })

  it('renders published news posts from the repository', async () => {
    blogRepo.listPublishedBlogPosts.mockResolvedValue([makeBlogRow()])

    const tree = await NeuigkeitenPage()

    expect(collectText(tree)).toContain('Quartierfest im Hof')
    expect(blogRepo.listPublishedBlogPosts).toHaveBeenCalledWith({ limit: 100, offset: 0 })
  })

  it('returns a fallback title when metadata cannot find the post', async () => {
    blogRepo.getPublishedBlogPostBySlug.mockResolvedValue(null)

    await expect(
      generateMetadata({ params: Promise.resolve({ slug: 'missing' }) }),
    ).resolves.toEqual({ title: 'Beitrag' })
  })

  it('calls notFound for a missing or failing published post', async () => {
    blogRepo.getPublishedBlogPostBySlug.mockResolvedValue(null)

    await expect(
      BlogPostPage({ params: Promise.resolve({ slug: 'missing' }) }),
    ).rejects.toThrow('NOT_FOUND')

    blogRepo.getPublishedBlogPostBySlug.mockRejectedValue(new Error('db unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(
      BlogPostPage({ params: Promise.resolve({ slug: 'missing' }) }),
    ).rejects.toThrow('NOT_FOUND')

    expect(navigation.notFound).toHaveBeenCalledTimes(2)
  })

  it('renders a published post from the repository', async () => {
    const row = makeBlogRow()
    blogRepo.getPublishedBlogPostBySlug.mockResolvedValue(row)

    const tree = await BlogPostPage({
      params: Promise.resolve({ slug: row.slug }),
    })

    expect(collectText(tree)).toContain(row.title)
    expect(collectText(tree)).toContain(row.content)
    expect(blogRepo.getPublishedBlogPostBySlug).toHaveBeenCalledWith(row.slug)
  })

  it('renders uploaded homepage news images directly without the optimizer', async () => {
    const imageUrl = '/api/files/internal/owner-1/1700000000000-bild.png'
    blogRepo.listPublishedBlogPosts.mockResolvedValue([makeBlogRow({ image_url: imageUrl })])

    const tree = await HomePage()
    const images = collectImageElements(tree).filter((element) => element.props.src === imageUrl)

    expect(images).toHaveLength(1)
    expect(images[0].props.unoptimized).toBe(true)
  })

  it('renders uploaded news list images directly without the optimizer', async () => {
    const imageUrl = '/api/files/internal/owner-1/1700000000000-bild.png'
    blogRepo.listPublishedBlogPosts.mockResolvedValue([makeBlogRow({ image_url: imageUrl })])

    const tree = await NeuigkeitenPage()
    const images = collectImageElements(tree).filter((element) => element.props.src === imageUrl)

    expect(images).toHaveLength(1)
    expect(images[0].props.unoptimized).toBe(true)
  })

  it('renders an uploaded article image directly without the optimizer', async () => {
    const imageUrl = '/api/files/internal/owner-1/1700000000000-bild.png'
    const row = makeBlogRow({ image_url: imageUrl })
    blogRepo.getPublishedBlogPostBySlug.mockResolvedValue(row)

    const tree = await BlogPostPage({
      params: Promise.resolve({ slug: row.slug }),
    })
    const images = collectImageElements(tree).filter((element) => element.props.src === imageUrl)

    expect(images).toHaveLength(1)
    expect(images[0].props.unoptimized).toBe(true)
  })
})
