import ProjectShowcasePage from '@/components/ProjectShowcasePage'
import { projectAssets } from '@/lib/projectAssets'

const assets = projectAssets.wogenau

export default function WogenauPage() {
  return (
    <ProjectShowcasePage
      eyebrow="Augsburger Genossenschaft · Holzbau · Gemeinschaftsflächen"
      title="WOGENAU"
      subtitle="Eine junge Wohnungsbaugenossenschaft aus Augsburg mit starkem Fokus auf bezahlbares, gemeinschaftliches Wohnen."
      heroImage={assets.hero}
      address="Siegfried-Aufhäuser-Str. 26 · 86157 Augsburg"
      intro={[
        'WOGENAU eG wurde 2019 gegründet, um die Tradition der Augsburger Wohnungsbaugenossenschaften in sozialer Verantwortung weiterzuführen. Nach einem Konzeptvergabeverfahren erhielt die Genossenschaft den Zuschlag für ein Grundstück im Sheridanpark.',
        'Geplant sind zwei Häuser mit vier Geschossen und 55 Wohnungen in Holzbauweise. Mehr als 300 Quadratmeter Gemeinschaftsfläche sollen Begegnung im Haus und im Quartier ermöglichen. Die Fertigstellung ist für Sommer 2026 vorgesehen.',
      ]}
      highlights={[
        {
          label: 'Lokal verankert',
          text: 'Die Genossenschaft ist in Augsburg entstanden und denkt das Projekt aus der Stadt heraus.',
        },
        {
          label: 'Gemeinschaft',
          text: 'Über 300 Quadratmeter Gemeinschaftsfläche schaffen Platz für Begegnung und Aktivitäten.',
        },
        {
          label: 'Holzbau',
          text: 'Zwei Häuser mit vier Geschossen werden in Holzbauweise errichtet.',
        },
      ]}
      facts={[
        { label: 'Umfang', value: '2 Häuser · 4 Geschosse · 55 Wohnungen' },
        { label: 'Gemeinschaftsflächen', value: 'Über 300 m²' },
        { label: 'Bauweise', value: 'Holzbau' },
        { label: 'Fertigstellung', value: 'Voraussichtlich Sommer 2026' },
      ]}
      website={{
        href: 'https://wogenau.haus',
        label: 'wogenau.haus',
      }}
      gallery={assets.gallery}
    />
  )
}
