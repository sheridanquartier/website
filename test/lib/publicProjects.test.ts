import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { projectAssets, type ProjectKey } from '@/lib/projectAssets'
import {
  PROJECT_FACT_ORDER,
  PROJECT_WEBSITE_LABEL,
  PUBLIC_PROJECT_ORDER,
  getProjectMetadata,
  getPublicProject,
  publicProjects,
  type ProjectFact,
  type PublicProject,
} from '@/lib/publicProjects'

const EXPECTED_PROJECT_ORDER: readonly ProjectKey[] = [
  'sheridan-junia',
  'wagnisshare',
  'wogenau',
]

const EXPECTED_FACT_LABELS = ['Umfang', 'Bauweise', 'Gemeinschaft', 'Status'] as const

// Operator-confirmed move-in dates as of 2026-12-04. These status values are
// intentionally independent of the production constants so a wrong product
// value cannot silently satisfy the assertions.
const CONFIRMED_MOVE_INS: Record<ProjectKey, string> = {
  'sheridan-junia': 'Einzug im Mai 2025',
  wagnisshare: 'Einzug im April 2026',
  wogenau: 'Einzug im November 2026',
}

const EXPECTED_PROJECT_FACTS: Record<ProjectKey, readonly ProjectFact[]> = {
  'sheridan-junia': [
    { label: 'Umfang', value: '3 Häuser · 33 Wohnungen' },
    { label: 'Bauweise', value: 'Holzbau über einer Tiefgarage' },
    { label: 'Gemeinschaft', value: '5 Gemeinschaftsorte · 1 Osteopathiepraxis' },
    { label: 'Status', value: 'Einzug im Mai 2025' },
  ],
  wagnisshare: [
    { label: 'Umfang', value: '3 Häuser · 46 Wohnungen' },
    { label: 'Bauweise', value: 'Nachhaltige, ökologische Bauweise' },
    { label: 'Gemeinschaft', value: 'Werkstatt, Dachgärten, Gemeinschaftsräume und Gästeappartement' },
    { label: 'Status', value: 'Einzug im April 2026' },
  ],
  wogenau: [
    { label: 'Umfang', value: '2 Häuser mit je 4 Vollgeschossen · 55 Wohnungen' },
    { label: 'Bauweise', value: 'Holzbau über einer Tiefgarage' },
    { label: 'Gemeinschaft', value: 'Über 300 m² Gemeinschaftsfläche' },
    { label: 'Status', value: 'Einzug im November 2026' },
  ],
}

const EXPECTED_CARD_FACTS: Record<ProjectKey, readonly string[]> = {
  'sheridan-junia': [
    '33 Wohnungen',
    '5 Gemeinschaftsorte · 1 Osteopathiepraxis',
    'Einzug im Mai 2025',
  ],
  wagnisshare: ['46 Wohnungen', 'Nachhaltige, ökologische Bauweise', 'Einzug im April 2026'],
  wogenau: ['55 Wohnungen', 'Holzbau über Tiefgarage', 'Einzug im November 2026'],
}

const OBSOLETE_WOGENAU_ANNOUNCED_MOVE_IN = 'Bezug war ab Mai 2026 angekündigt'
const OBSOLETE_WOGENAU_LAST_UNIT_CLAIM = 'letzte Wohnung'
const OBSOLETE_WOGENAU_JUNE_CLAIM = 'Juni 2026'

const EXPECTED_CARD_FACT_LEADS: Record<ProjectKey, string> = {
  'sheridan-junia': '33 Wohnungen',
  wagnisshare: '46 Wohnungen',
  wogenau: '55 Wohnungen',
}

const EXPECTED_GALLERY_LENGTHS: Record<ProjectKey, number> = {
  'sheridan-junia': 6,
  wagnisshare: 8,
  wogenau: 6,
}

const EXPECTED_WOGENAU_GALLERY_FILES = [
  'wogenau-herbstansicht.avif',
  'wogenau-fassade-eingang.avif',
  'wogenau-innenhof-treppen.avif',
  'wogenau-treppenhaus.avif',
  'wogenau-wohnraum.avif',
  'wogenau-balkon.avif',
] as const

const WOGENAU_VISUALISATION_SRC =
  '/images/redesign/wogenau/wogenau-visualisierung-ansicht.avif'

const OBSOLETE_COMPLETION_CLAIM = 'Fertigstellung voraussichtlich Sommer 2026'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const PUBLIC_SOURCE_ROOTS = ['app', 'components', 'lib'] as const
// The user-approved Sheridan count is 33 Wohnungen. Only the outdated 32 count
// must never appear on public surfaces.
const DISALLOWED_DWELLING_COUNT = '32 Wohnungen' as const
const IGNORED_SOURCE_DIRS = new Set([
  'node_modules',
  '.next',
  'dist',
  'build',
  'coverage',
  'out',
  '.turbo',
  '__tests__',
  '__snapshots__',
  'test',
  'tests',
])

/**
 * Recursively lists every TypeScript surface below a source root. Test and
 * build output directories are skipped so the scan only covers shipped code.
 */
async function collectSourceFiles(rootDir: string): Promise<string[]> {
  const entries = await readdir(rootDir, { withFileTypes: true })
  const files: string[] = []

  for (const entry of entries) {
    const fullPath = path.join(rootDir, entry.name)

    if (entry.isDirectory()) {
      if (IGNORED_SOURCE_DIRS.has(entry.name)) {
        continue
      }

      files.push(...(await collectSourceFiles(fullPath)))
      continue
    }

    if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name)) {
      files.push(fullPath)
    }
  }

  return files
}

function collectStrings(value: unknown, found: string[] = []): string[] {
  if (typeof value === 'string') {
    found.push(value)
    return found
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      collectStrings(entry, found)
    }
    return found
  }

  if (value !== null && typeof value === 'object') {
    for (const entry of Object.values(value)) {
      collectStrings(entry, found)
    }
  }

  return found
}

function expectNonEmptyString(value: string, label: string) {
  expect(typeof value, `${label} must be a string`).toBe('string')
  expect(value.trim().length, `${label} must not be blank`).toBeGreaterThan(0)
}

describe('public project catalogue', () => {
  it('exposes the fixed public project order', () => {
    expect(publicProjects.map((project) => project.key)).toEqual(EXPECTED_PROJECT_ORDER)
    expect(PUBLIC_PROJECT_ORDER).toEqual(EXPECTED_PROJECT_ORDER)
  })

  it('contains exactly three projects with unique keys and unique hrefs', () => {
    const keys = publicProjects.map((project) => project.key)
    const hrefs = publicProjects.map((project) => project.href)

    expect(publicProjects).toHaveLength(3)
    expect(new Set(keys).size).toBe(3)
    expect(new Set(hrefs).size).toBe(3)

    for (const project of publicProjects) {
      expect(project.href).toBe(`/projekte/${project.key}`)
    }
  })

  it('returns the same catalogue entries through getPublicProject', () => {
    for (const project of publicProjects) {
      expect(getPublicProject(project.key)).toBe(project)
    }
  })

  it.each(EXPECTED_PROJECT_ORDER)(
    '%s uses the exact Steckbrief labels in the required order',
    (key) => {
      const project = getPublicProject(key)

      expect(project.facts.map((fact) => fact.label)).toEqual([...EXPECTED_FACT_LABELS])
      expect(project.facts.map((fact) => fact.label)).toEqual([...PROJECT_FACT_ORDER])
    }
  )

  it.each(EXPECTED_PROJECT_ORDER)(
    '%s publishes the exact four Steckbrief fact values in order',
    (key) => {
      const project = getPublicProject(key)

      expect(project.facts).toHaveLength(4)
      expect(project.facts).toEqual(EXPECTED_PROJECT_FACTS[key])
    }
  )

  it('publishes the approved Sheridan dwelling count and Osteopathiepraxis in the full object', () => {
    const sheridan = getPublicProject('sheridan-junia')
    // Serialize the complete PublicProject object so newly added public fields
    // (title, eyebrow, address, portraitHeading, website, cta, ...) are covered
    // automatically instead of relying on a hand-picked subset.
    const serialized = JSON.stringify(sheridan)

    // Guard the intent of the full-object serialization: these fields must not
    // fall back to a hand-picked subset again.
    for (const field of [
      'title',
      'eyebrow',
      'address',
      'portraitHeading',
      'website',
      'cta',
    ] as const) {
      expect(serialized, `serialized Sheridan project must include "${field}"`).toContain(
        `"${field}"`
      )
    }

    // The user-approved public content states 33 Wohnungen and names the
    // Osteopathiepraxis; only the outdated 32 count must never surface.
    expect(serialized).not.toContain('32 Wohnungen')
    expect(serialized).toContain('33 Wohnungen')
    expect(serialized).toContain('Osteopathiepraxis')
  })

  it.each(EXPECTED_PROJECT_ORDER)(
    '%s exposes exactly the approved card facts including its confirmed move-in date',
    (key) => {
      const project = getPublicProject(key)

      expect(project.cardFacts).toHaveLength(3)
      expect(new Set(project.cardFacts).size).toBe(3)
      expect(project.cardFacts[0]).toBe(EXPECTED_CARD_FACT_LEADS[key])
      expect(project.cardFacts).toEqual(EXPECTED_CARD_FACTS[key])

      // The third card fact is the operator-confirmed move-in month and must
      // match the Status fact of the same project, never another project's.
      expect(project.cardFacts[2]).toBe(CONFIRMED_MOVE_INS[key])
      const status = project.facts.find((fact) => fact.label === 'Status')
      expect(status?.value).toBe(CONFIRMED_MOVE_INS[key])

      project.cardFacts.forEach((fact, index) => {
        expectNonEmptyString(fact, `${key} cardFacts[${index}]`)
      })
    }
  )

  it('uses one uniform, non-empty website label for every project', () => {
    expect(PROJECT_WEBSITE_LABEL).toBe('Zur Projektwebsite')

    for (const project of publicProjects) {
      expect(project.website.label).toBe(PROJECT_WEBSITE_LABEL)
      expectNonEmptyString(project.website.label, `${project.key} website label`)
      expect(project.website.href).toMatch(/^https:\/\/[^\s]+$/)
    }
  })

  it('contains no empty or whitespace-only text anywhere in the content model', () => {
    for (const project of publicProjects) {
      const strings = collectStrings(project)

      expect(strings.length, `${project.key} must expose text content`).toBeGreaterThan(0)
      strings.forEach((value, index) => {
        expectNonEmptyString(value, `${project.key} string #${index}`)
      })
    }
  })

  it('never repeats the obsolete "Fertigstellung voraussichtlich Sommer 2026" claim', () => {
    const serialized = JSON.stringify(publicProjects)

    expect(serialized).not.toContain(OBSOLETE_COMPLETION_CLAIM)
    for (const value of collectStrings(publicProjects)) {
      expect(value).not.toContain(OBSOLETE_COMPLETION_CLAIM)
    }
  })

  it('publishes the confirmed WOGENAU move-in and drops every obsolete WOGENAU timeframe', () => {
    const wogenau = getPublicProject('wogenau')
    const status = wogenau.facts.find((fact) => fact.label === 'Status')
    // Serialize the complete project so the move-in requirement covers the
    // Status fact, the card fact, the summary, and the running prose at once.
    const serialized = JSON.stringify(wogenau)

    expect(status, 'WOGENAU must publish a Status fact').toBeDefined()
    expect(status?.value).toBe('Einzug im November 2026')
    expect(wogenau.cardFacts[2]).toBe('Einzug im November 2026')
    expect(serialized).toContain('Einzug im November 2026')

    // The obsolete announced/completion/assignment wording must not survive
    // anywhere in the full WOGENAU project.
    expect(serialized).not.toContain(OBSOLETE_WOGENAU_ANNOUNCED_MOVE_IN)
    expect(serialized).not.toContain(OBSOLETE_WOGENAU_LAST_UNIT_CLAIM)
    expect(serialized).not.toContain(OBSOLETE_WOGENAU_JUNE_CLAIM)
    expect(serialized).not.toContain(OBSOLETE_COMPLETION_CLAIM)
  })

  it.each(EXPECTED_PROJECT_ORDER)(
    '%s exposes individual metadata with canonical, Open Graph URL and redesign hero',
    (key) => {
      const project = getPublicProject(key)
      const hero = projectAssets[key].hero
      const metadata = getProjectMetadata(project)
      const openGraph = metadata.openGraph as {
        url?: string
        title?: string
        images?: Array<{ url?: string; alt?: string }>
      }
      const twitter = metadata.twitter as { images?: string[] }

      expect(metadata.title).toBe(project.title)
      expect(metadata.description).toBe(project.summary)
      expect(metadata.alternates?.canonical).toBe(project.href)
      expect(openGraph.url).toBe(project.href)
      expect(openGraph.title).toBe(project.title)
      expect(openGraph.images?.[0]?.url).toBe(hero.src)
      expect(openGraph.images?.[0]?.alt).toBe(hero.alt)
      expect(twitter.images).toEqual([hero.src])

      expect(hero.src).toMatch(/^\/images\/redesign\//)
    }
  )

  it('gives every project distinct canonical URLs, Open Graph URLs, titles and hero images', () => {
    const canonicals = publicProjects.map((project) => getProjectMetadata(project).alternates?.canonical)
    const openGraphUrls = publicProjects.map((project) => {
      const openGraph = getProjectMetadata(project).openGraph as { url?: string }
      return openGraph.url
    })
    const titles = publicProjects.map((project) => getProjectMetadata(project).title)
    const heroes = publicProjects.map((project) => {
      const openGraph = getProjectMetadata(project).openGraph as {
        images?: Array<{ url?: string }>
      }
      return openGraph.images?.[0]?.url
    })

    expect(new Set(canonicals).size).toBe(3)
    expect(new Set(openGraphUrls).size).toBe(3)
    expect(new Set(titles).size).toBe(3)
    expect(new Set(heroes).size).toBe(3)
  })

  it.each(EXPECTED_PROJECT_ORDER)(
    '%s uses the exact gallery length and only redesign AVIF assets for hero, card and gallery',
    (key) => {
      const assetSet = projectAssets[key]
      const gallerySources = assetSet.gallery.map((image) => image.src)
      const allSources = [assetSet.hero.src, assetSet.card.src, ...gallerySources]

      expect(assetSet.gallery).toHaveLength(EXPECTED_GALLERY_LENGTHS[key])
      // Hero and card intentionally reuse one another.
      expect(assetSet.card.src).toBe(assetSet.hero.src)
      expect(new Set(gallerySources).size).toBe(gallerySources.length)

      // Sheridan and wagnis may reuse the hero inside the gallery. WOGENAU's
      // gallery is current photography only and must not repeat the rendered hero.
      if (key === 'wogenau') {
        expect(gallerySources).not.toContain(assetSet.hero.src)
      } else {
        expect(gallerySources).toContain(assetSet.hero.src)
      }

      for (const src of allSources) {
        expect(src.startsWith('/images/redesign/'), `${key} asset ${src}`).toBe(true)
        expect(src.endsWith('.avif'), `${key} asset ${src}`).toBe(true)
      }
    }
  )

  it('gives WOGENAU the six approved gallery photos plus the labelled visualisation, counting hero and card once', () => {
    const assetSet = projectAssets.wogenau
    const gallerySources = assetSet.gallery.map((image) => image.src)
    const expectedSources = EXPECTED_WOGENAU_GALLERY_FILES.map(
      (file) => `/images/redesign/wogenau/${file}`
    )
    const uniqueSetSources = new Set([
      assetSet.hero.src,
      assetSet.card.src,
      ...gallerySources,
    ])

    expect(assetSet.hero.src).toBe(WOGENAU_VISUALISATION_SRC)
    expect(assetSet.card.src).toBe(WOGENAU_VISUALISATION_SRC)
    expect(assetSet.card.alt).toBe(assetSet.hero.alt)
    expect(assetSet.hero.alt).toContain('Architekturvisualisierung')
    expect(assetSet.hero.alt).toContain('WOGENAU')

    expect(gallerySources).toHaveLength(expectedSources.length)
    expect(new Set(gallerySources).size).toBe(expectedSources.length)
    expect([...new Set(gallerySources)].sort()).toEqual([...expectedSources].sort())
    expect(gallerySources).not.toContain(WOGENAU_VISUALISATION_SRC)

    // Hero and card are the same visualisation, so the whole published set is
    // the six current photos plus exactly one unique rendered asset.
    expect(uniqueSetSources.size).toBe(expectedSources.length + 1)
    expect([...uniqueSetSources].sort()).toEqual(
      [WOGENAU_VISUALISATION_SRC, ...expectedSources].sort()
    )
  })

  it('keeps every project fully populated for the shared showcase page', () => {
    for (const project of publicProjects as readonly PublicProject[]) {
      expectNonEmptyString(project.title, `${project.key} title`)
      expectNonEmptyString(project.eyebrow, `${project.key} eyebrow`)
      expectNonEmptyString(project.summary, `${project.key} summary`)
      expectNonEmptyString(project.subtitle, `${project.key} subtitle`)
      expectNonEmptyString(project.address, `${project.key} address`)
      expectNonEmptyString(project.portraitHeading, `${project.key} portraitHeading`)

      expect(project.intro.length).toBeGreaterThan(0)
      expect(project.highlights).toHaveLength(3)
      expect(project.facts).toHaveLength(4)

      for (const highlight of project.highlights) {
        expectNonEmptyString(highlight.label, `${project.key} highlight label`)
        expectNonEmptyString(highlight.text, `${project.key} highlight text`)
      }

      for (const fact of project.facts) {
        expectNonEmptyString(fact.value, `${project.key} ${fact.label} value`)
      }
    }
  })
})

describe('public source surfaces', () => {
  it('never hardcodes the outdated 32 dwelling count in app/, components/ or lib/ sources', async () => {
    const sourceFiles = (
      await Promise.all(
        PUBLIC_SOURCE_ROOTS.map((root) => collectSourceFiles(path.join(REPO_ROOT, root)))
      )
    ).flat()

    expect(sourceFiles.length, 'no public source files were scanned').toBeGreaterThan(0)

    const offenders: string[] = []
    for (const file of sourceFiles) {
      const contents = await readFile(file, 'utf8')

      if (contents.includes(DISALLOWED_DWELLING_COUNT)) {
        offenders.push(
          `${path.relative(REPO_ROOT, file)} contains "${DISALLOWED_DWELLING_COUNT}"`
        )
      }
    }

    expect(offenders).toEqual([])
  })

  it('keeps the mobile home on the central catalogue and approved project assets', async () => {
    const source = await readFile(path.join(REPO_ROOT, 'components', 'MobileHome.tsx'), 'utf8')

    // The mobile home must consume the shared catalogue and asset manifest
    // instead of maintaining a second, divergent project list.
    expect(source).toMatch(/@\/lib\/publicProjects/)
    expect(source).toMatch(/@\/lib\/projectAssets/)
    expect(source).toMatch(/\bpublicProjects\b/)
    expect(source).toMatch(/\bprojectAssets\b/)

    // No legacy local project image directories and no stale dwelling counts.
    expect(source).not.toMatch(/\/images\/(?:SheridanParkUndJunia|Wagnis|Wogenau)\//i)
    expect(source).not.toContain(DISALLOWED_DWELLING_COUNT)
  })
})
