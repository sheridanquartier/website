import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { projectAssets, type ProjectAssetSet, type ProjectKey } from '@/lib/projectAssets'

const projectKeys: ProjectKey[] = ['sheridan-junia', 'wagnisshare', 'wogenau']
const publicRoot = path.join(process.cwd(), 'public')

function toDiskPath(src: string) {
  return path.join(publicRoot, src.replace(/^\//, ''))
}

function allImages(assetSet: ProjectAssetSet) {
  return [assetSet.hero, assetSet.card, ...assetSet.gallery]
}

describe('approved project asset manifest', () => {
  it.each(projectKeys)('%s uses optimized AVIF derivatives under /images/redesign', (key) => {
    for (const image of allImages(projectAssets[key])) {
      expect(image.src, key).toMatch(/^\/images\/redesign\/[a-z0-9-]+\/[a-z0-9-]+\.avif$/)
      expect(image.alt.trim().length, `${image.src} alt text`).toBeGreaterThan(20)
      expect(image.alt, `${image.src} alt text`).not.toMatch(/prototyp|visualisierung|rendering/i)
    }
  })

  it.each(projectKeys)('%s uses the same high-quality architecture image for hero and card', (key) => {
    const assetSet = projectAssets[key]

    expect(assetSet.card.src).toBe(assetSet.hero.src)
    expect(assetSet.card.alt).toBe(assetSet.hero.alt)
  })

  it.each(projectKeys)('%s keeps a balanced, duplicate-free 6-8 image gallery', (key) => {
    const gallery = projectAssets[key].gallery
    const uniqueSources = new Set(gallery.map((image) => image.src))

    expect(gallery.length).toBeGreaterThanOrEqual(6)
    expect(gallery.length).toBeLessThanOrEqual(8)
    expect(uniqueSources.size).toBe(gallery.length)
    expect(gallery.some((image) => image.src === projectAssets[key].hero.src)).toBe(true)
  })

  it.each(projectKeys)('%s ships every referenced asset as a non-empty AVIF file', (key) => {
    for (const image of allImages(projectAssets[key])) {
      const diskPath = toDiskPath(image.src)
      expect(existsSync(diskPath), `missing asset: ${image.src}`).toBe(true)
      expect(statSync(diskPath).size, `empty asset: ${image.src}`).toBeGreaterThan(0)

      const header = readFileSync(diskPath).subarray(4, 12).toString('ascii')
      expect(header, `${image.src} is not an AVIF image`).toContain('ftyp')
      expect(header, `${image.src} is not an AVIF image`).toContain('avif')
    }
  })

  it('does not reference prototype, legacy, or rendering assets', () => {
    const sources = projectKeys.flatMap((key) => allImages(projectAssets[key]).map((image) => image.src))
    const joined = sources.join('\n')

    expect(joined).not.toMatch(/prototype-assets|modell|visualisierung|rendering/i)
    expect(sources.every((src) => src.startsWith('/images/redesign/'))).toBe(true)
    expect(sources.some((src) => /^\/(SheridanParkUndJunia|Wagnis|Wogenau)\//.test(src))).toBe(false)
    expect(sources.some((src) => src.includes('dsc6014-b') || src.includes('dsc3592-b'))).toBe(false)
  })

  it('uses the approved real architecture photos as project heroes', () => {
    expect(projectAssets['sheridan-junia'].hero.src).toContain('sheridan-park-junia-abendansicht.avif')
    expect(projectAssets.wagnisshare.hero.src).toContain('wagnisshare-abend-wohnhof.avif')
    expect(projectAssets.wogenau.hero.src).toContain('wogenau-herbstansicht.avif')
  })
})
