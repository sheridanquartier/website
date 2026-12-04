import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Image from 'next/image'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HomePage from '@/app/page'
import ProjektePage from '@/app/projekte/page'
import WogenauPage from '@/app/projekte/wogenau/page'
import SheridanJuniaPage from '@/app/projekte/sheridan-junia/page'
import WagnissharePage from '@/app/projekte/wagnisshare/page'
import Footer from '@/components/Footer'
import ProjectShowcasePage from '@/components/ProjectShowcasePage'
import AssetLabel from '@/components/ui/AssetLabel'
import NeuigkeitenPage from '@/app/neuigkeiten/page'
import BlogPostPage, {
  generateMetadata,
} from '@/app/neuigkeiten/[slug]/page'
import { projectAssets, type ProjectImage, type ProjectKey } from '@/lib/projectAssets'
import type { PublicProject } from '@/lib/publicProjects'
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
  verifyCookie: vi.fn(async (): Promise<unknown> => null),
}))

const nextHeaders = vi.hoisted(() => ({
  cookies: vi.fn(async () => ({
    get: vi.fn((): unknown => undefined),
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
type AssetLabelElement = ReactElement<{ label?: string; compact?: boolean }>

interface HeadingElement {
  tag: 'h1' | 'h2' | 'h3'
  text: string
}

/**
 * Collects real heading elements in document order so the public homepage
 * section order can be verified structurally instead of by loose substring
 * positions in the flattened text.
 */
function collectHeadingElements(
  node: ReactNode,
  found: HeadingElement[] = []
): HeadingElement[] {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return found
  }

  if (Array.isArray(node)) {
    for (const child of node) {
      collectHeadingElements(child, found)
    }

    return found
  }

  if (!isValidElement(node)) {
    return found
  }

  if (node.type === 'h1' || node.type === 'h2' || node.type === 'h3') {
    found.push({ tag: node.type, text: collectText(node).trim() })
  }

  collectHeadingElements((node.props as { children?: ReactNode }).children, found)

  return found
}

// Independent, operator-confirmed homepage card expectations (2026-12-04).
const EXPECTED_HOME_CARD_MOVE_INS: ReadonlyArray<{ title: string; moveIn: string }> = [
  { title: 'Sheridan Park & Junia', moveIn: 'Einzug im Mai 2025' },
  { title: 'wagnisSHARE', moveIn: 'Einzug im April 2026' },
  { title: 'WOGENAU', moveIn: 'Einzug im November 2026' },
]

function collectArticleElements(
  node: ReactNode,
  found: ReactElement[] = []
): ReactElement[] {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return found
  }

  if (Array.isArray(node)) {
    for (const child of node) {
      collectArticleElements(child, found)
    }

    return found
  }

  if (!isValidElement(node)) {
    return found
  }

  if (node.type === 'article') {
    found.push(node)
  }

  collectArticleElements((node.props as { children?: ReactNode }).children, found)

  return found
}

interface ShowcasePageProps {
  project: PublicProject
  heroImage: ProjectImage
  gallery: readonly ProjectImage[]
}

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

function collectAssetLabelElements(
  node: ReactNode,
  found: AssetLabelElement[] = []
): AssetLabelElement[] {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return found
  }

  if (Array.isArray(node)) {
    for (const child of node) {
      collectAssetLabelElements(child, found)
    }

    return found
  }

  if (!isValidElement(node)) {
    return found
  }

  if (node.type === AssetLabel) {
    found.push(node as AssetLabelElement)
  }

  collectAssetLabelElements((node.props as { children?: ReactNode }).children, found)

  return found
}

function visibleAssetLabels(node: ReactNode): AssetLabelElement[] {
  return collectAssetLabelElements(node).filter((element) => element.props.label)
}

/**
 * Expands the `ProjectShowcasePage` element returned by a detail page so the
 * shared showcase component is actually rendered in the test tree. The detail
 * pages themselves only return the element with their project/assets props.
 */
function renderShowcasePage(pageElement: ReactElement): ReactNode {
  if (!isValidElement(pageElement) || pageElement.type !== ProjectShowcasePage) {
    throw new Error('expected the detail page to return a ProjectShowcasePage element')
  }

  return ProjectShowcasePage(pageElement.props as ShowcasePageProps)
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
    authCookies.verifyCookie.mockReset()
    authCookies.verifyCookie.mockImplementation(async () => null)
    nextHeaders.cookies.mockReset()
    nextHeaders.cookies.mockImplementation(async () => ({
      get: vi.fn((): unknown => undefined),
    }))
  })

  it('does not query the blog repository or render the removed internal-only sections', async () => {
    // No blog mock is configured for this test: the public homepage must not
    // need any blog data query at all.
    const tree = await HomePage()
    const text = collectText(tree)

    expect(blogRepo.listPublishedBlogPosts).not.toHaveBeenCalled()
    expect(blogRepo.getPublishedBlogPostBySlug).not.toHaveBeenCalled()

    // The former repository-driven news preview/empty state must be gone.
    expect(text).not.toContain('Aktuell sind keine Beiträge veröffentlicht.')
    expect(text).not.toContain('Aktuell im Quartier')
    expect(text).not.toContain('Was in unserer Nachbarschaft passiert.')
    expect(text).not.toContain('Unser gemeinsamer Alltag')
    expect(text).not.toContain('Alles Wichtige für unseren gemeinsamen Alltag.')
  })

  it('renders the homepage in hero → Wohnprojekte → Orientierung order', async () => {
    const tree = await HomePage()
    const headings = collectHeadingElements(tree).filter(
      (heading) => heading.tag !== 'h3'
    )

    // Exactly the three public homepage headings, in contract order:
    // Hero-H1 → Wohnprojekte-H2 → Orientierung-H2.
    expect(headings.map((heading) => heading.tag)).toEqual(['h1', 'h2', 'h2'])
    expect(headings.map((heading) => heading.text)).toEqual([
      'Drei Wohnprojekte. Eine Nachbarschaft.',
      'Drei Wohnprojekte – eine Nachbarschaft.',
      'Das Quartier auf einen Blick.',
    ])

    // The removed news/alltag headings and their eyebrows must not render.
    const text = collectText(tree)
    for (const removedCopy of [
      'Aktuell im Quartier',
      'Was in unserer Nachbarschaft passiert.',
      'Unser gemeinsamer Alltag',
      'Alles Wichtige für unseren gemeinsamen Alltag.',
    ]) {
      expect(text, `homepage must not render "${removedCopy}"`).not.toContain(
        removedCopy
      )
    }
  })

  it('renders each homepage project card with its own confirmed move-in month', async () => {
    const tree = await HomePage()
    const articles = collectArticleElements(tree)

    // The public homepage renders exactly the three project cards, so each
    // article can be matched to its project title.
    expect(articles).toHaveLength(EXPECTED_HOME_CARD_MOVE_INS.length)

    const allMoveIns = EXPECTED_HOME_CARD_MOVE_INS.map((card) => card.moveIn)
    const matchedArticles: ReactElement[] = []

    for (const { title, moveIn } of EXPECTED_HOME_CARD_MOVE_INS) {
      const cardArticles = articles.filter((article) =>
        collectText(article).includes(title)
      )

      expect(
        cardArticles,
        `homepage must render exactly one project card for ${title}`
      ).toHaveLength(1)

      const card = cardArticles[0]
      const cardText = collectText(card)
      matchedArticles.push(card)

      expect(cardText, `${title} card must show "${moveIn}"`).toContain(moveIn)

      for (const otherMoveIn of allMoveIns.filter(
        (candidate) => candidate !== moveIn
      )) {
        expect(
          cardText,
          `${title} card must not show another project's "${otherMoveIn}"`
        ).not.toContain(otherMoveIn)
      }
    }

    // Guard against two project titles accidentally matching the same article.
    expect(new Set(matchedArticles).size).toBe(EXPECTED_HOME_CARD_MOVE_INS.length)
  })

  it('renders none of the internal everyday tools as public homepage function cards', async () => {
    // Inspect only the HomePage render tree, so labels from Navigation,
    // MobileHome, or other internal components cannot produce false positives.
    const text = collectText(await HomePage())
    const internalOnlyTools = [
      'Kalender',
      'Raumbuchung',
      'Schwarzes Brett',
      'Verleihpool',
      'Nachbarschaftshilfe',
    ]

    for (const tool of internalOnlyTools) {
      expect(
        text,
        `public homepage must not render the internal tool "${tool}"`
      ).not.toContain(tool)
    }
  })

  it('uses the approved Bewohnerportal CTA and no legacy skill wording on the homepage', async () => {
    const text = collectText(await HomePage())

    expect(text).toContain('Bewohnerportal')
    expect(text).not.toContain('Nachbarschaftshilfe')
    expect(text).not.toContain('Skillpool')
    expect(text).not.toMatch(/\bSkills\b/)
  })

  it('renders the logged-in portal entry point as "Mein Quartier"', async () => {
    authCookies.verifyCookie.mockResolvedValueOnce({ id: 'resident-1' })
    nextHeaders.cookies.mockResolvedValueOnce({
      get: vi.fn((): unknown => ({ value: 'session-token' })),
    })

    const text = collectText(await HomePage())

    expect(text).toContain('Mein Quartier öffnen')
  })

  it('renders the footer without the former project admin entry', () => {
    const text = collectText(Footer())

    expect(text).toContain('Bewohnerportal')
    expect(text).not.toContain('Projekt-Admin')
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

describe('WOGENAU visualisation badge', () => {
  afterEach(() => {
    blogRepo.listPublishedBlogPosts.mockReset()
    authCookies.verifyCookie.mockReset()
    authCookies.verifyCookie.mockImplementation(async () => null)
    nextHeaders.cookies.mockReset()
    nextHeaders.cookies.mockImplementation(async () => ({
      get: vi.fn((): unknown => undefined),
    }))
  })

  it('renders the Visualisierung badge twice on the homepage: hero triptych and WOGENAU card', async () => {
    const tree = await HomePage()
    const allLabels = collectAssetLabelElements(tree)
    const visibleLabels = visibleAssetLabels(tree)

    // The hero triptych and the project-card grid each mount one AssetLabel per
    // project, so six slots exist but only the WOGENAU asset carries a label.
    expect(allLabels).toHaveLength(6)
    expect(allLabels.map((element) => element.props.label ?? null)).toEqual([
      null,
      null,
      'Visualisierung',
      null,
      null,
      'Visualisierung',
    ])
    expect(visibleLabels).toHaveLength(2)
    expect(visibleLabels.map((element) => element.props.label)).toEqual([
      'Visualisierung',
      'Visualisierung',
    ])

    // Hero triptych uses the compact badge, the project card the regular badge.
    expect(visibleLabels[0].props.compact).toBe(true)
    expect(visibleLabels[1].props.compact).toBeFalsy()

    // The visible text comes from the asset label, not from ad-hoc copy.
    expect(projectAssets.wogenau.hero.label).toBe('Visualisierung')
    expect(projectAssets.wogenau.card.label).toBe('Visualisierung')

    const rendered = visibleLabels.map((element) => renderToStaticMarkup(element)).join('')
    expect(rendered.match(/Visualisierung/g)).toHaveLength(2)
  })

  it('renders exactly one Visualisierung badge on the /projekte WOGENAU card', () => {
    const tree = ProjektePage()
    const allLabels = collectAssetLabelElements(tree)
    const visibleLabels = visibleAssetLabels(tree)

    expect(allLabels).toHaveLength(3)
    expect(visibleLabels).toHaveLength(1)
    expect(visibleLabels[0].props.label).toBe(projectAssets.wogenau.card.label)
    expect(visibleLabels[0].props.compact).toBeFalsy()

    // Sheridan and wagnis keep their unlabelled badge slots.
    expect(
      allLabels.filter((element) => element !== visibleLabels[0]).every(
        (element) => element.props.label === undefined
      )
    ).toBe(true)

    expect(renderToStaticMarkup(visibleLabels[0])).toContain('Visualisierung')
  })

  it('renders one Visualisierung badge on the WOGENAU detail hero and keeps the gallery photo-only', () => {
    const tree = renderShowcasePage(WogenauPage())
    const visibleLabels = visibleAssetLabels(tree)
    const images = collectImageElements(tree)
    const gallerySources = projectAssets.wogenau.gallery.map((image) => image.src)

    expect(collectAssetLabelElements(tree)).toHaveLength(1)
    expect(visibleLabels).toHaveLength(1)
    expect(visibleLabels[0].props.label).toBe(projectAssets.wogenau.hero.label)
    expect(renderToStaticMarkup(visibleLabels[0])).toContain('Visualisierung')

    // The first image is the labelled hero; all remaining images are gallery
    // photos and none of them is the rendered visualisation.
    expect(images.slice(1).map((element) => element.props.src)).toEqual(gallerySources)
    expect(images.slice(1).map((element) => element.props.src)).not.toContain(
      projectAssets.wogenau.hero.src
    )
    expect(projectAssets.wogenau.gallery.every((image) => image.label === undefined)).toBe(true)
    expect(
      gallerySources.every(
        (src) => !/visualisierung|rendering|prototyp/i.test(src)
      )
    ).toBe(true)
  })

  const unlabeledDetailPages: Array<[ProjectKey, () => ReactElement]> = [
    ['sheridan-junia', SheridanJuniaPage],
    ['wagnisshare', WagnissharePage],
  ]

  it.each(unlabeledDetailPages)(
    '%s detail page renders no visualisation badge and keeps the gallery photo-only',
    (key, Page) => {
      const tree = renderShowcasePage(Page())
      const visibleLabels = visibleAssetLabels(tree)
      const images = collectImageElements(tree)
      const gallerySources = projectAssets[key].gallery.map((image) => image.src)

      expect(visibleLabels).toHaveLength(0)
      expect(collectAssetLabelElements(tree).every((element) => !element.props.label)).toBe(true)
      expect(projectAssets[key].hero.label).toBeUndefined()
      expect(projectAssets[key].card.label).toBeUndefined()

      expect(images.slice(1).map((element) => element.props.src)).toEqual(gallerySources)
      expect(images.slice(1).map((element) => element.props.src)).not.toContain(
        projectAssets.wogenau.hero.src
      )
      expect(projectAssets[key].gallery.every((image) => image.label === undefined)).toBe(true)
    }
  )
})
