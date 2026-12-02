import { isValidElement, type ReactElement, type ReactNode } from 'react'
import Image from 'next/image'
import { describe, expect, it } from 'vitest'
import PostCard from '@/components/PostCard'
import TradeCard from '@/components/TradeCard'
import LendItemCard from '@/components/LendItemCard'
import MobileHome from '@/components/MobileHome'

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
