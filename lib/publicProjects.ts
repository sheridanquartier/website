import type { Metadata } from 'next'
import { projectAssets, type ProjectImage, type ProjectKey } from '@/lib/projectAssets'

/**
 * Zentrale, typsichere Inhaltsquelle für die drei öffentlichen Wohnprojekte.
 *
 * Reihenfolge, Steckbrief-Labels, Highlight-Struktur und Website-CTA werden hier
 * einmal festgelegt. Homepage, Projektübersicht und Detailseiten lesen daraus,
 * damit die öffentlichen Inhalte nicht auseinanderlaufen.
 */

export const PROJECT_FACT_ORDER = ['Umfang', 'Bauweise', 'Gemeinschaft', 'Status'] as const
export type ProjectFactLabel = (typeof PROJECT_FACT_ORDER)[number]

export interface ProjectFact {
  label: ProjectFactLabel
  value: string
}

interface FactValues {
  umfang: string
  bauweise: string
  gemeinschaft: string
  status: string
}

function buildFacts(values: FactValues): readonly ProjectFact[] {
  return [
    { label: 'Umfang', value: values.umfang },
    { label: 'Bauweise', value: values.bauweise },
    { label: 'Gemeinschaft', value: values.gemeinschaft },
    { label: 'Status', value: values.status },
  ]
}

export interface ProjectHighlight {
  label: string
  text: string
}

interface HighlightValues {
  /** Träger oder Idee des Projekts */
  traeger: ProjectHighlight
  /** Architektur oder Umfang */
  architektur: ProjectHighlight
  /** Gemeinschaft oder Alltag */
  gemeinschaft: ProjectHighlight
}

function buildHighlights(values: HighlightValues): readonly ProjectHighlight[] {
  return [values.traeger, values.architektur, values.gemeinschaft]
}

export const PROJECT_WEBSITE_LABEL = 'Zur Projektwebsite' as const

export interface ProjectWebsite {
  href: string
  label: typeof PROJECT_WEBSITE_LABEL
}

export interface ProjectCta {
  title: string
  text: string
  href: string
  label: string
}

export interface PublicProject {
  key: ProjectKey
  href: string
  title: string
  eyebrow: string
  summary: string
  cardFacts: readonly string[]
  subtitle: string
  address: string
  intro: readonly string[]
  portraitHeading: string
  highlights: readonly ProjectHighlight[]
  facts: readonly ProjectFact[]
  website: ProjectWebsite
  cta?: ProjectCta
}

const publicProjectByKey = {
  'sheridan-junia': {
    key: 'sheridan-junia',
    href: '/projekte/sheridan-junia',
    title: 'Sheridan Park & Junia',
    eyebrow: 'Baugemeinschaft · Holzbau · Sheridanpark',
    summary:
      'Drei Häuser in Holzbauweise über einer Tiefgarage – mit 33 Wohnungen, fünf Gemeinschaftsorten und einer Osteopathiepraxis im Erdgeschoss.',
    cardFacts: ['33 Wohnungen', '5 Gemeinschaftsorte · 1 Osteopathiepraxis', 'Einzug im Mai 2025'],
    subtitle:
      'Drei Häuser mit 33 Wohnungen, gemeinschaftlich geplant und im Alltag geteilt – mit fünf Gemeinschaftsorten und einer Osteopathiepraxis im Erdgeschoss.',
    address: 'Siegfried-Aufhäuser-Str. 15, 17, 19 · 86157 Augsburg',
    intro: [
      'Sheridan Park & Junia ist eine Baugemeinschaft für nachhaltiges Mehrgenerationenwohnen im Herzen des Sheridanparks. In drei Häusern sind zwischen 2021 und 2024 33 Wohnungen in Holzbauweise über einer Tiefgarage entstanden, geplant von lattkearchitekten und PLAN-Z Architekten. Im Mai 2025 zogen die Bewohnerinnen und Bewohner ein.',
      'Neben den privaten Wohnungen gehören fünf Gemeinschaftsorte und eine Osteopathiepraxis zum Projekt. Sie machen die Baugemeinschaft auch im Erdgeschoss und im Quartier sichtbar.',
    ],
    portraitHeading: 'Ein Hof, der allen gehört.',
    highlights: buildHighlights({
      traeger: {
        label: 'Baugemeinschaft',
        text: 'Geplant und getragen wurde das Projekt von der Baugemeinschaft selbst – als Ort für nachhaltiges Mehrgenerationenwohnen.',
      },
      architektur: {
        label: 'Holzbau über Tiefgarage',
        text: 'Drei Häuser mit 33 Wohnungen teilen sich eine Tiefgarage; die Gebäude sind in Holzbauweise realisiert.',
      },
      gemeinschaft: {
        label: 'Fünf Gemeinschaftsorte',
        text: 'Fünf Gemeinschaftsorte und eine Osteopathiepraxis im Erdgeschoss öffnen das Projekt zum Alltag und zum Quartier.',
      },
    }),
    facts: buildFacts({
      umfang: '3 Häuser · 33 Wohnungen',
      bauweise: 'Holzbau über einer Tiefgarage',
      gemeinschaft: '5 Gemeinschaftsorte · 1 Osteopathiepraxis',
      status: 'Einzug im Mai 2025',
    }),
    website: {
      href: 'https://www.sheridanparkundjunia.de',
      label: PROJECT_WEBSITE_LABEL,
    },
    cta: {
      title: 'Gästeappartement buchen',
      text: 'Bewohnerinnen und Bewohner können das Gästeappartement für Besuche direkt online reservieren.',
      href: 'https://sheridanpark-augsburg.de/gaesteappartement',
      label: 'Zur Buchung',
    },
  },
  wagnisshare: {
    key: 'wagnisshare',
    href: '/projekte/wagnisshare',
    title: 'wagnisSHARE',
    eyebrow: 'Genossenschaft · Teilen · Nachbarschaft',
    summary:
      '46 Wohnungen in drei Häusern, Einzug im April 2026 – mit Werkstatt, Dachgärten, Gemeinschaftsräumen und Gästeappartement.',
    cardFacts: ['46 Wohnungen', 'Nachhaltige, ökologische Bauweise', 'Einzug im April 2026'],
    subtitle:
      'Ein genossenschaftliches Wohnprojekt, das Räume, Ressourcen und Verantwortung bewusst teilt.',
    address: 'Siegfried-Aufhäuser-Str. 21, 23, 25 · 86157 Augsburg',
    intro: [
      'wagnisSHARE ist das neunte Projekt der Münchner Wohnbaugenossenschaft wagnis eG und ihr erstes außerhalb Münchens. Im Sheridanpark sind drei Häuser mit 46 Wohnungen in nachhaltiger, ökologischer Bauweise entstanden, geplant von N-V-O Nuyken von Oefele Architekten. Im April 2026 zogen die Bewohnerinnen und Bewohner ein.',
      'Der Name ist Programm: SHARE steht für den Sheridanpark und für die Idee, durch solidarisches Teilen bewusster mit Ressourcen umzugehen. Eine Werkstatt, Dachgärten, Gemeinschaftsräume und ein Gästeappartement schaffen Räume für Nachbarschaft und Begegnung.',
    ],
    portraitHeading: 'Teilen ist hier Programm.',
    highlights: buildHighlights({
      traeger: {
        label: 'wagnis-Idee',
        text: 'Als neuntes Projekt der wagnis eG und erstes außerhalb Münchens bringt wagnisSHARE genossenschaftliches Wohnen in den Sheridanpark.',
      },
      architektur: {
        label: '46 Wohnungen',
        text: 'Drei Häuser mit 46 Wohnungen sind in nachhaltiger, ökologischer Bauweise entstanden.',
      },
      gemeinschaft: {
        label: 'Alltag teilen',
        text: 'Werkstatt, Dachgärten, Gemeinschaftsräume und Gästeappartement sind feste Teile des Konzepts.',
      },
    }),
    facts: buildFacts({
      umfang: '3 Häuser · 46 Wohnungen',
      bauweise: 'Nachhaltige, ökologische Bauweise',
      gemeinschaft: 'Werkstatt, Dachgärten, Gemeinschaftsräume und Gästeappartement',
      status: 'Einzug im April 2026',
    }),
    website: {
      href: 'https://www.wagnis.org/projekte/realisierte-projekte/wagnisshare-augsburg.html',
      label: PROJECT_WEBSITE_LABEL,
    },
  },
  wogenau: {
    key: 'wogenau',
    href: '/projekte/wogenau',
    title: 'WOGENAU',
    eyebrow: 'Augsburger Genossenschaft · Holzbau · Gemeinschaftsflächen',
    summary:
      'Zwei Häuser mit je vier Vollgeschossen, 55 Wohnungen und über 300 Quadratmetern Gemeinschaftsfläche in Holzbauweise über einer Tiefgarage.',
    cardFacts: ['55 Wohnungen', 'Holzbau über Tiefgarage', 'Einzug im November 2026'],
    subtitle:
      'Eine junge Augsburger Wohnungsbaugenossenschaft mit Fokus auf bezahlbares, gemeinschaftliches Wohnen.',
    address: 'Siegfried-Aufhäuser-Str. 26 · 86157 Augsburg',
    intro: [
      'WOGENAU eG wurde 2019 gegründet, um die Tradition der Augsburger Wohnungsbaugenossenschaften in sozialer Verantwortung weiterzuführen. Nach einem Konzeptvergabeverfahren erhielt die Genossenschaft den Zuschlag für ein Grundstück im Sheridanpark.',
      'Das Projekt umfasst zwei Häuser mit je vier Vollgeschossen und 55 Wohnungen in Holzbauweise über einer Tiefgarage. Mehr als 300 Quadratmeter Gemeinschaftsfläche schaffen Platz für Begegnung im Haus und im Quartier. Gebaut wurde von 2023 bis 2026; im November 2026 zogen die Bewohnerinnen und Bewohner ein.',
    ],
    portraitHeading: 'Eine Genossenschaft aus Augsburg.',
    highlights: buildHighlights({
      traeger: {
        label: 'Augsburger Genossenschaft',
        text: 'WOGENAU eG wurde 2019 in Augsburg gegründet und führt die Tradition genossenschaftlichen Wohnens fort.',
      },
      architektur: {
        label: 'Holzbau über Tiefgarage',
        text: 'Zwei Häuser mit je vier Vollgeschossen und 55 Wohnungen sind in Holzbauweise über einer Tiefgarage geplant und gebaut.',
      },
      gemeinschaft: {
        label: 'Über 300 m² Gemeinschaft',
        text: 'Mehr als 300 Quadratmeter Gemeinschaftsfläche sind für Begegnung und gemeinsame Aktivitäten vorgesehen.',
      },
    }),
    facts: buildFacts({
      umfang: '2 Häuser mit je 4 Vollgeschossen · 55 Wohnungen',
      bauweise: 'Holzbau über einer Tiefgarage',
      gemeinschaft: 'Über 300 m² Gemeinschaftsfläche',
      status: 'Einzug im November 2026',
    }),
    website: {
      href: 'https://wogenau.haus',
      label: PROJECT_WEBSITE_LABEL,
    },
  },
} satisfies Record<ProjectKey, PublicProject>

/** Einzige öffentliche Sortierung: Sheridan Park & Junia, wagnisSHARE, WOGENAU. */
export const PUBLIC_PROJECT_ORDER = ['sheridan-junia', 'wagnisshare', 'wogenau'] as const satisfies readonly ProjectKey[]

export const publicProjects: readonly PublicProject[] = PUBLIC_PROJECT_ORDER.map(
  (key) => publicProjectByKey[key]
)

export function getPublicProject(key: ProjectKey): PublicProject {
  return publicProjectByKey[key]
}

/** Erzeugt die seitenspezifischen Metadaten inklusive Hero-Bild aus den Projektassets. */
export function getProjectMetadata(project: PublicProject): Metadata {
  const hero: ProjectImage = projectAssets[project.key].hero

  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: project.href },
    openGraph: {
      type: 'website',
      url: project.href,
      title: project.title,
      description: project.summary,
      images: [{ url: hero.src, alt: hero.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: project.title,
      description: project.summary,
      images: [hero.src],
    },
  }
}
