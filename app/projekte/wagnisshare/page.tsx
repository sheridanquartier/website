import ProjectShowcasePage from '@/components/ProjectShowcasePage'
import { projectAssets } from '@/lib/projectAssets'

const assets = projectAssets.wagnisshare

export default function WagnissharePage() {
  return (
    <ProjectShowcasePage
      eyebrow="Genossenschaft · Teilen · Nachbarschaft"
      title="wagnisSHARE"
      subtitle="Ein genossenschaftliches Wohnprojekt, das Räume, Ressourcen und Verantwortung bewusst teilt."
      heroImage={assets.hero}
      address="Siegfried-Aufhäuser-Str. 21, 23, 25 · 86157 Augsburg"
      intro={[
        'wagnisSHARE ist das neunte Projekt der Münchner Wohnbaugenossenschaft wagnis eG und ihr erstes außerhalb Münchens. Im Sheridanpark sind drei Häuser mit 46 Wohnungen entstanden, geplant von N-V-O Nuyken von Oefele Architekten. Seit April 2026 sind die Wohnungen bezogen.',
        'Der Name ist Programm: SHARE steht für den Sheridanpark und für die Idee, durch solidarisches Teilen bewusster mit Ressourcen umzugehen. Eine Werkstatt, Dachgärten, Gemeinschaftsräume und ein Gästeapartment schaffen Räume für Nachbarschaft und Begegnung.',
      ]}
      highlights={[
        {
          label: 'Teilen',
          text: 'Werkstatt, Dachgärten und Gemeinschaftsräume sind zentraler Teil des Konzepts.',
        },
        {
          label: '46 Wohnungen',
          text: 'Drei Häuser mit 46 Wohnungen bringen unterschiedliche Haushalte zusammen.',
        },
        {
          label: 'Bezogen',
          text: 'Seit April 2026 ist wagnisSHARE bewohnt und Teil des Quartiersalltags.',
        },
      ]}
      facts={[
        { label: 'Umfang', value: '3 Häuser · 46 Wohnungen' },
        { label: 'Bezug', value: 'Bezogen seit April 2026' },
        {
          label: 'Gemeinschaft',
          value: 'Werkstatt, Dachgärten, Gemeinschaftsräume und Gästeapartment',
        },
        { label: 'Planung', value: 'N-V-O Nuyken von Oefele Architekten und Stadtplaner' },
      ]}
      website={{
        href: 'https://www.wagnis.org/projekte/neubauprojekte/wagnisshare.html',
        label: 'wagnis.org/projekte/wagnisshare',
      }}
      gallery={assets.gallery}
    />
  )
}
