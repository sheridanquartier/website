import ProjectShowcasePage from '@/components/ProjectShowcasePage'
import { projectAssets } from '@/lib/projectAssets'

const assets = projectAssets['sheridan-junia']

export default function SheridanJuniaPage() {
  return (
    <ProjectShowcasePage
      eyebrow="Baugemeinschaft · Holzbau · Sheridanpark"
      title="Sheridan Park & Junia"
      subtitle="Drei Häuser, gemeinschaftlich geplant und im Alltag geteilt – mit Gemeinschaftsraum und Gewerbeeinheiten im Erdgeschoss."
      heroImage={assets.hero}
      address="Siegfried-Aufhäuser-Str. 15, 17, 19 · 86157 Augsburg"
      intro={[
        'Sheridan Park & Junia ist eine Baugemeinschaft für nachhaltiges Mehrgenerationenwohnen im Herzen des Sheridanparks. In drei Häusern ist zwischen 2021 und 2024 ein Holzbau über einer Tiefgarage entstanden, geplant von lattkearchitekten und PLAN-Z Architekten.',
        'Neben den privaten Wohnungen gehören ein Gemeinschaftsraum und Gewerbeeinheiten zum Projekt. Sie machen die Baugemeinschaft auch im Erdgeschoss und im Quartier sichtbar.',
      ]}
      highlights={[
        {
          label: 'Holzbau',
          text: 'Die drei Häuser sind in Holzbauweise über einer gemeinsamen Tiefgarage realisiert.',
        },
        {
          label: 'Gemeinschaft',
          text: 'Ein Gemeinschaftsraum schafft Platz für Treffen und gemeinsame Aktivitäten im Haus.',
        },
        {
          label: 'Erdgeschoss',
          text: 'Gewerbeeinheiten ergänzen das Wohnen und öffnen das Projekt zum Quartier hin.',
        },
      ]}
      facts={[
        { label: 'Häuser', value: '3 Häuser' },
        { label: 'Bauweise', value: 'Holzbau über einer Tiefgarage' },
        { label: 'Nutzungen', value: 'Gemeinschaftsraum und Gewerbeeinheiten' },
        { label: 'Realisierung', value: '2021–2024' },
      ]}
      website={{
        href: 'https://www.sheridanparkundjunia.de',
        label: 'sheridanparkundjunia.de',
      }}
      cta={{
        title: 'Gästeappartement buchen',
        text: 'Bewohnerinnen und Bewohner können das Gästeappartement für Besuche direkt online reservieren.',
        href: 'https://sheridanpark-augsburg.de/gaesteappartement',
        label: 'Zur Buchung',
      }}
      gallery={assets.gallery}
    />
  )
}
