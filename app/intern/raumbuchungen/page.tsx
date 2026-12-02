import Link from 'next/link'
import { ArrowRight, CheckCircle2, ChevronDown, DoorOpen, Info, MapPin } from 'lucide-react'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'

interface SharedSpace {
  name: string
  description: string
  link?: string
  price?: string
}

interface CommunitySpaces {
  id: CommunityId
  intro: string
  spaces: SharedSpace[]
}

const communitySpaces: CommunitySpaces[] = [
  {
    id: 'sheridan-junia',
    intro: 'Bereits genutzte Gemeinschaftsflächen in den drei Häusern von Sheridan Park & Junia.',
    spaces: [
      {
        name: 'Gemeinschaftsraum mit Lesenest',
        description: 'Großer Raum mit Küche und Lesenest für Treffen, Feiern und gemeinsame Aktivitäten.',
        link: '/intern/raumbuchungen/gemeinschaftsraum',
        price: '8 € pro Stunde',
      },
      {
        name: 'Gästeappartement',
        description: 'Unterkunft für bis zu vier Gäste mit Bad, Schlafsofa, Hochbett und WLAN.',
        link: '/intern/raumbuchungen/gaesteappartement',
        price: '30 € pro Nacht',
      },
      {
        name: 'Werkstatt',
        description: 'Geteilte Fläche für handwerkliche Arbeiten und gemeinschaftliche Projekte.',
      },
      {
        name: 'Kulturschuppen',
        description: 'Ort für Kultur, Veranstaltungen und Begegnung innerhalb der Gemeinschaft.',
      },
      {
        name: 'Fahrradwerkstatt',
        description: 'Gemeinsam genutzte Werkstatt mit Werkzeug für Pflege und Reparatur von Fahrrädern.',
      },
    ],
  },
  {
    id: 'wagnisshare',
    intro: 'Gemeinschaftlich geplante Orte von wagnisSHARE für Teilen, Begegnung und Nachbarschaft.',
    spaces: [
      {
        name: 'Gemeinschaftsraum',
        description: 'Gemeinsamer Raum für Treffen, Veranstaltungen und Aktivitäten im Haus.',
      },
      {
        name: 'Gästeappartement',
        description: 'Geteilte Unterkunft für den Besuch von Bewohnerinnen und Bewohnern.',
      },
      {
        name: 'Werkstatt',
        description: 'Gemeinschaftlich ausgestattete Fläche für Reparaturen und eigene Projekte.',
      },
      {
        name: 'Dachgärten und Dachterrassen',
        description: 'Gemeinsame Freiflächen über den Häusern für Aufenthalt, Garten und Begegnung.',
      },
      {
        name: 'Offener Quartiersplatz',
        description: 'Nach Süden geöffneter Platz als Treffpunkt zwischen Haus und Quartier.',
      },
    ],
  },
  {
    id: 'wogenau',
    intro: 'Mehr als 300 Quadratmeter gemeinschaftliche Innen- und Außenflächen bei WOGENAU.',
    spaces: [
      {
        name: 'Gemeinschaftsraum',
        description: 'Große gemeinschaftlich nutzbare Innenfläche für Treffen und Veranstaltungen.',
      },
      {
        name: 'Gästeappartement',
        description: 'Geteilte Unterkunft für Gäste aus dem persönlichen Umfeld der Bewohner.',
      },
      {
        name: 'Dachterrasse',
        description: 'Gemeinsame Freifläche mit Blick über das Quartier.',
      },
      {
        name: 'Gemeinschaftsgarten',
        description: 'Grüne Fläche für gemeinsames Gärtnern, Aufenthalt und nachbarschaftliche Aktivitäten.',
      },
      {
        name: 'Innenhof und Vorplatz',
        description: 'Offene Begegnungsorte, die das Haus mit dem umliegenden Quartier verbinden.',
      },
    ],
  },
]

function SpaceCard({ space }: { space: SharedSpace }) {
  return (
    <details className="group overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)] [&::-webkit-details-marker]:hidden">
        <DoorOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
        <span className="min-w-0 flex-1 text-[0.86rem] font-semibold leading-snug">{space.name}</span>
        <ChevronDown
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 group-open:rotate-180"
        />
      </summary>

      <div className="border-t border-[var(--color-border)] px-3.5 pb-3.5 pt-3">
        <p className="mb-0 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">
          {space.description}
        </p>

        {space.link ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[0.72rem] font-semibold text-[var(--color-text)]">
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[var(--color-success)]" />
              Online buchbar · {space.price}
            </span>
            <Link
              href={space.link}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 text-[0.76rem] font-semibold text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
            >
              Details & Buchung
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <p className="mb-0 mt-3 text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Noch keine Online-Buchung verfügbar
          </p>
        )}
      </div>
    </details>
  )
}

export default function GemeinschaftsflaechenPage() {
  const totalSpaces = communitySpaces.reduce((sum, community) => sum + community.spaces.length, 0)
  const bookableSpaces = communitySpaces.reduce(
    (sum, community) => sum + community.spaces.filter((space) => Boolean(space.link)).length,
    0
  )

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <p className="app-kicker">Übersicht</p>
        <h1 className="mb-1.5 max-w-[24ch] text-[1.55rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.85rem]">
          Räume und Flächen, die wir teilen.
        </h1>
        <p className="mb-0 max-w-[60ch] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
          Diese Übersicht zeigt, welche Gemeinschaftsflächen in den drei Projekten vorhanden oder geplant sind.
          Wo bereits eine Online-Buchung möglich ist, führt die Fläche direkt zu den Details.
        </p>

        <div className="mt-4 grid max-w-[32rem] grid-cols-3 divide-x divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-3">
          {[
            { value: communitySpaces.length, label: 'Projekte' },
            { value: totalSpaces, label: 'Flächen' },
            { value: bookableSpaces, label: 'buchbar' },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <div className="text-[1.2rem] font-bold leading-none">{item.value}</div>
              <div className="mt-1 text-[0.66rem] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="space-y-4 sm:space-y-5">
        {communitySpaces.map((community) => {
          const availableCount = community.spaces.filter((space) => Boolean(space.link)).length

          return (
            <section
              key={community.id}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5"
              aria-labelledby={`community-${community.id}`}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                    <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                    Projekt
                  </div>
                  <h2 id={`community-${community.id}`} className="mb-1 text-[1.1rem] leading-tight">
                    {COMMUNITIES[community.id].name}
                  </h2>
                  <p className="mb-0 max-w-[54ch] text-[0.8rem] leading-relaxed text-[var(--color-text-muted)]">
                    {community.intro}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[0.66rem] font-semibold text-[var(--color-text-muted)]">
                  {availableCount > 0 ? `${availableCount} buchbar` : 'Übersicht'}
                </span>
              </div>

              <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                {community.spaces.map((space) => (
                  <SpaceCard key={space.name} space={space} />
                ))}
              </div>
            </section>
          )
        })}
      </div>

      <section className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-info-soft)] text-[var(--color-info)]">
          <Info aria-hidden="true" className="h-4 w-4" />
        </span>
        <div>
          <h2 className="mb-1 text-[0.86rem] font-bold">Die Übersicht wächst mit dem Quartier.</h2>
          <p className="mb-0 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">
            Buchungswege und weitere Details werden ergänzt, sobald sie von den jeweiligen Projekten bereitgestellt werden.
          </p>
        </div>
      </section>
    </div>
  )
}
