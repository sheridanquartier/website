import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { projectAssets, type ProjectAssetSet, type ProjectKey } from '@/lib/projectAssets'

const projectKeys: ProjectKey[] = ['sheridan-junia', 'wagnisshare', 'wogenau']
const publicRoot = path.join(process.cwd(), 'public')

const WOGENAU_VISUALISATION_SRC =
  '/images/redesign/wogenau/wogenau-visualisierung-ansicht.avif'

// Exact delivery fingerprint of the client-approved WOGENAU visualisation.
const WOGENAU_VISUALISATION_SHA256 =
  '25ef8b12214ffa64eaa267b3beb21520555be0e2dac2339a251e4ba1274501b1'
const WOGENAU_VISUALISATION_BYTES = 441182
const WOGENAU_VISUALISATION_MAX_BYTES = 500 * 1024

// The six current BGG photos that form the complete WOGENAU gallery.
const WOGENAU_GALLERY_FILES = [
  'wogenau-herbstansicht.avif',
  'wogenau-fassade-eingang.avif',
  'wogenau-innenhof-treppen.avif',
  'wogenau-treppenhaus.avif',
  'wogenau-wohnraum.avif',
  'wogenau-balkon.avif',
] as const

const RENDERED_ASSET_PATTERN = /visualisierung|rendering|prototyp/i

function toDiskPath(src: string) {
  return path.join(publicRoot, src.replace(/^\//, ''))
}

function allImages(assetSet: ProjectAssetSet) {
  return [assetSet.hero, assetSet.card, ...assetSet.gallery]
}

/**
 * Reads the largest `ispe` (image spatial extents) box from an AVIF file.
 * Encoders may embed thumbnail entries first, so the largest box represents the
 * delivered image dimensions.
 */
function largestAvifDimensions(file: Buffer) {
  let offset = -1
  let width = 0
  let height = 0

  while ((offset = file.indexOf('ispe', offset + 1)) !== -1) {
    if (offset + 16 > file.length) {
      break
    }

    const candidateWidth = file.readUInt32BE(offset + 8)
    const candidateHeight = file.readUInt32BE(offset + 12)

    if (candidateWidth * candidateHeight > width * height) {
      width = candidateWidth
      height = candidateHeight
    }
  }

  return { width, height }
}

describe('approved project asset manifest', () => {
  it.each(projectKeys)('%s uses optimized AVIF derivatives under /images/redesign', (key) => {
    for (const image of allImages(projectAssets[key])) {
      expect(image.src, key).toMatch(/^\/images\/redesign\/[a-z0-9-]+\/[a-z0-9-]+\.avif$/)
      expect(image.alt.trim().length, `${image.src} alt text`).toBeGreaterThan(20)
    }
  })

  it.each(projectKeys)('%s uses the same high-quality architecture image for hero and card', (key) => {
    const assetSet = projectAssets[key]

    expect(assetSet.card.src).toBe(assetSet.hero.src)
    expect(assetSet.card.alt).toBe(assetSet.hero.alt)
  })

  it.each(projectKeys)('%s keeps a balanced, duplicate-free 6-8 image gallery', (key) => {
    const assetSet = projectAssets[key]
    const gallery = assetSet.gallery
    const uniqueSources = new Set(gallery.map((image) => image.src))

    expect(gallery.length).toBeGreaterThanOrEqual(6)
    expect(gallery.length).toBeLessThanOrEqual(8)
    expect(uniqueSources.size).toBe(gallery.length)

    // Sheridan and wagnis reuse their hero inside the gallery. WOGENAU instead
    // keeps its rendered hero out of the gallery, which holds current photos only.
    if (key === 'wogenau') {
      expect(uniqueSources.has(assetSet.hero.src)).toBe(false)
    } else {
      expect(uniqueSources.has(assetSet.hero.src)).toBe(true)
    }
  })

  it.each(projectKeys)(
    '%s ships every referenced asset as a non-empty, sensibly sized AVIF file',
    (key) => {
      for (const image of allImages(projectAssets[key])) {
        const diskPath = toDiskPath(image.src)
        expect(existsSync(diskPath), `missing asset: ${image.src}`).toBe(true)
        expect(statSync(diskPath).size, `empty asset: ${image.src}`).toBeGreaterThan(0)

        const file = readFileSync(diskPath)
        const header = file.subarray(4, 12).toString('ascii')
        expect(header, `${image.src} is not an AVIF image`).toContain('ftyp')
        expect(header, `${image.src} is not an AVIF image`).toContain('avif')

        const { width, height } = largestAvifDimensions(file)
        expect(width, `${image.src} width`).toBeGreaterThanOrEqual(500)
        expect(height, `${image.src} height`).toBeGreaterThanOrEqual(500)
        expect(width, `${image.src} width`).toBeLessThanOrEqual(4000)
        expect(height, `${image.src} height`).toBeLessThanOrEqual(4000)
        expect(width / height, `${image.src} aspect ratio`).toBeGreaterThan(0.3)
        expect(width / height, `${image.src} aspect ratio`).toBeLessThan(3.5)
      }
    }
  )

  it('does not reference prototype, legacy, or unapproved rendering assets', () => {
    const sources = projectKeys.flatMap((key) =>
      allImages(projectAssets[key]).map((image) => image.src)
    )
    const photoSources = sources.filter((src) => src !== WOGENAU_VISUALISATION_SRC)

    expect(photoSources.join('\n')).not.toMatch(/prototype-assets|modell|visualisierung|rendering/i)
    expect(sources.every((src) => src.startsWith('/images/redesign/'))).toBe(true)
    expect(sources.some((src) => /^\/(SheridanParkUndJunia|Wagnis|Wogenau)\//.test(src))).toBe(false)
    expect(sources.some((src) => src.includes('dsc6014-b') || src.includes('dsc3592-b'))).toBe(false)
  })

  it('uses approved real architecture photos for Sheridan/wagnis and a labelled visualisation for WOGENAU', () => {
    expect(projectAssets['sheridan-junia'].hero.src).toContain(
      'sheridan-park-junia-abendansicht.avif'
    )
    expect(projectAssets.wagnisshare.hero.src).toContain('wagnisshare-abend-wohnhof.avif')
    expect(projectAssets.wogenau.hero.src).toBe(WOGENAU_VISUALISATION_SRC)
  })

  it('uses the same labelled WOGENAU architecture visualisation for hero and card', () => {
    const { hero, card } = projectAssets.wogenau

    expect(hero.src).toBe(WOGENAU_VISUALISATION_SRC)
    expect(card.src).toBe(WOGENAU_VISUALISATION_SRC)
    expect(card.alt).toBe(hero.alt)
    expect(hero.alt).toContain('Architekturvisualisierung')
    expect(hero.alt).toMatch(/WOGENAU/)
  })

  it('publishes exactly one rendered visualisation and labels it as such', () => {
    const rendered = projectKeys.flatMap((key) =>
      allImages(projectAssets[key])
        .filter(
          (image) =>
            RENDERED_ASSET_PATTERN.test(image.src) || RENDERED_ASSET_PATTERN.test(image.alt)
        )
        .map((image) => image.src)
    )

    expect(new Set(rendered)).toEqual(new Set([WOGENAU_VISUALISATION_SRC]))
  })

  it('keeps every real photo free of visualisation, rendering, or prototype labels', () => {
    const photoImages = projectKeys.flatMap((key) => {
      const assetSet = projectAssets[key]
      const images = [...assetSet.gallery]

      if (key !== 'wogenau') {
        images.push(assetSet.hero, assetSet.card)
      }

      return images
    })

    for (const image of photoImages) {
      expect(image.src, `${image.src} must be a real photo path`).not.toMatch(
        RENDERED_ASSET_PATTERN
      )
      expect(image.alt, `${image.src} must be a real photo alt text`).not.toMatch(
        RENDERED_ASSET_PATTERN
      )
    }
  })

  it('keeps the WOGENAU gallery to the six approved current BGG photos without the visualisation', () => {
    const gallery = projectAssets.wogenau.gallery
    const gallerySources = gallery.map((image) => image.src)
    const expectedSources = WOGENAU_GALLERY_FILES.map(
      (file) => `/images/redesign/wogenau/${file}`
    )

    expect(gallery).toHaveLength(6)
    expect(new Set(gallerySources).size).toBe(6)
    expect([...gallerySources].sort()).toEqual([...expectedSources].sort())
    expect(gallerySources).not.toContain(WOGENAU_VISUALISATION_SRC)

    for (const image of gallery) {
      expect(image.alt, `${image.src} gallery alt text`).not.toMatch(RENDERED_ASSET_PATTERN)
    }
  })

  it('decodes the exact WOGENAU visualisation with sharp as an opaque 1920x1280 AVIF', async () => {
    const diskPath = toDiskPath(WOGENAU_VISUALISATION_SRC)
    const file = readFileSync(diskPath)

    expect(file.byteLength, 'exact delivery size in bytes').toBe(
      WOGENAU_VISUALISATION_BYTES
    )
    expect(file.byteLength, 'visualisation stays within 500 KiB').toBeLessThanOrEqual(
      WOGENAU_VISUALISATION_MAX_BYTES
    )
    expect(createHash('sha256').update(file).digest('hex')).toBe(
      WOGENAU_VISUALISATION_SHA256
    )

    const metadata = await sharp(diskPath).metadata()

    // sharp reports AVIF images through its HEIF container decoder. Accept the
    // concrete value sharp delivers while still rejecting any non-AVIF format.
    expect(metadata.format, 'sharp AVIF container format').toMatch(/^(heif|avif)$/)
    expect(metadata.width, 'width').toBe(1920)
    expect(metadata.height, 'height').toBe(1280)
    expect(metadata.space, 'colour space').toBe('srgb')
    expect(metadata.hasAlpha, 'alpha channel').toBe(false)

    const stats = await sharp(diskPath).stats()
    expect(stats.isOpaque, 'fully opaque').toBe(true)
  })
})
