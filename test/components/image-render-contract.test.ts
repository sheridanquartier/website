import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Image from 'next/image'
import { describe, expect, it } from 'vitest'
import PostCard from '@/components/PostCard'
import TradeCard from '@/components/TradeCard'
import LendItemCard from '@/components/LendItemCard'
import MobileHome from '@/components/MobileHome'
import AssetLabel from '@/components/ui/AssetLabel'
import { projectAssets } from '@/lib/projectAssets'

type ImageElement = ReactElement<{ src?: string; unoptimized?: boolean }>
type AssetLabelElement = ReactElement<{ label?: string; compact?: boolean }>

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

const IMAGE_URL = '/api/files/internal/owner-1/1700000000000-bild.png'

describe('dynamic image render contract', () => {
  it('makes resident post cards render uploaded images directly without the optimizer', () => {
    const tree = PostCard({
      title: 'Titel',
      description: 'Beschreibung',
      type: 'angebot',
      category: 'Sonstiges',
      community: 'wogenau',
      contactName: 'Name',
      contactInfo: 'kontakt@example.test',
      expiresAt: '2026-12-31T00:00:00.000Z',
      createdAt: '2026-12-01T00:00:00.000Z',
      imageUrl: IMAGE_URL,
    })

    const images = collectImageElements(tree)
    expect(images).toHaveLength(1)
    expect(images[0].props).toMatchObject({ src: IMAGE_URL, unoptimized: true })
  })

  it('makes resident trade cards render uploaded images directly without the optimizer', () => {
    const tree = TradeCard({
      title: 'Titel',
      description: 'Beschreibung',
      type: 'tausch',
      community: 'wogenau',
      contactName: 'Name',
      contactInfo: 'kontakt@example.test',
      expiresAt: '2026-12-31T00:00:00.000Z',
      createdAt: '2026-12-01T00:00:00.000Z',
      imageUrl: IMAGE_URL,
    })

    const images = collectImageElements(tree)
    expect(images).toHaveLength(1)
    expect(images[0].props).toMatchObject({ src: IMAGE_URL, unoptimized: true })
  })

  it('makes resident lending cards render uploaded images directly without the optimizer', () => {
    const tree = LendItemCard({
      name: 'Bohrmaschine',
      category: 'werkzeug',
      community: 'wogenau',
      available: true,
      imageUrl: IMAGE_URL,
    })

    const images = collectImageElements(tree)
    expect(images).toHaveLength(1)
    expect(images[0].props).toMatchObject({ src: IMAGE_URL, unoptimized: true })
  })

  it('makes public mobile news images render directly', () => {
    const tree = MobileHome({
      isLoggedIn: false,
      posts: [
        {
          id: 'blog-1',
          title: 'Neuigkeit',
          slug: 'neuigkeit',
          excerpt: null,
          image_url: IMAGE_URL,
          published_at: '2026-12-01T00:00:00.000Z',
          community: 'wogenau',
        },
        {
          id: 'blog-2',
          title: 'Weitere Neuigkeit',
          slug: 'weitere-neuigkeit',
          excerpt: null,
          image_url: IMAGE_URL,
          published_at: '2026-11-30T00:00:00.000Z',
          community: 'wogenau',
        },
      ],
    })

    const dynamicImages = collectImageElements(tree).filter(
      (element) => element.props.src === IMAGE_URL
    )

    expect(dynamicImages).toHaveLength(2)
    expect(dynamicImages.every((element) => element.props.unoptimized === true)).toBe(true)
  })
})

describe('WOGENAU visualisation badge render contract', () => {
  it('renders exactly one Visualisierung badge on the MobileHome WOGENAU card', () => {
    const tree = MobileHome({ isLoggedIn: false, posts: [] })
    const allLabels = collectAssetLabelElements(tree)
    const visibleLabels = allLabels.filter((element) => element.props.label)

    // MobileHome mounts one AssetLabel per project card; only WOGENAU is labelled.
    expect(allLabels).toHaveLength(3)
    expect(visibleLabels).toHaveLength(1)
    expect(visibleLabels[0].props.label).toBe(projectAssets.wogenau.card.label)
    expect(visibleLabels[0].props.label).toBe('Visualisierung')
    expect(visibleLabels[0].props.compact).toBeFalsy()
    expect(allLabels.filter((element) => element !== visibleLabels[0])).toHaveLength(2)
    expect(
      allLabels
        .filter((element) => element !== visibleLabels[0])
        .every((element) => element.props.label === undefined)
    ).toBe(true)

    expect(renderToStaticMarkup(visibleLabels[0])).toContain('Visualisierung')
  })

  it('renders no badge markup for unlabelled assets', () => {
    // Sheridan/wagnis assets carry no label, so the shared component must not
    // emit an empty badge shell for them.
    expect(AssetLabel({ label: undefined })).toBeNull()
    expect(renderToStaticMarkup(AssetLabel({ label: undefined }))).toBe('')
    expect(projectAssets['sheridan-junia'].card.label).toBeUndefined()
    expect(projectAssets.wagnisshare.card.label).toBeUndefined()
  })
})
