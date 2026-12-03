import Link from 'next/link'
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  DoorOpen,
  Lightbulb,
  Package,
} from 'lucide-react'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'
import { formatDate } from '@/lib/utils/dateFormat'

interface BoardPost {
  id: string
  title: string
  description: string
  type: 'angebot' | 'gesuch' | 'tausch'
  category: string
  community: CommunityId
  created_at: string
  expires_at: string
}

interface EventItem {
  id: string
  title: string
  location?: string | null
  starts_at: string
  community: CommunityId
}

interface SkillItem {
  id: string
  title: string
  description: string
  type: 'skill-angebot' | 'skill-gesuch'
  community: CommunityId
  created_at: string
}

interface LendItem {
  id: string
  name: string
  category: string
  available: boolean
  community: CommunityId
}

interface MobileInternalDashboardProps {
  activePostsCount: number
  upcomingEventsCount: number
  lendItemsCount: number
  recentPosts: BoardPost[]
  upcomingEvents: EventItem[]
  recentSkills: SkillItem[]
  recentLendItems: LendItem[]
}

const actions = [
  {
    href: '/intern/schwarzes-brett',
    label: 'Schwarzes Brett',
    hint: 'Suchen, anbieten, tauschen',
    icon: ClipboardList,
  },
  {
    href: '/intern/skills',
    label: 'Nachbarschaftshilfe',
    hint: 'Wissen teilen',
    icon: Lightbulb,
  },
  {
    href: '/intern/verleihpool',
    label: 'Verleihpool',
    hint: 'Dinge gemeinsam nutzen',
    icon: Package,
  },
  {
    href: '/intern/kalender',
    label: 'Kalender',
    hint: 'Sehen, was ansteht',
    icon: CalendarDays,
  },
  {
    href: '/intern/raumbuchungen',
    label: 'Räume',
    hint: 'Gemeinschaftsflächen & Buchung',
    icon: DoorOpen,
  },
]

const typeLabels: Record<BoardPost['type'], string> = {
  angebot: 'Angebot',
  gesuch: 'Gesuch',
  tausch: 'Tausch',
}

export default function MobileInternalDashboard({
  activePostsCount,
  upcomingEventsCount,
  lendItemsCount,
  recentPosts,
  upcomingEvents,
  recentSkills,
  recentLendItems,
}: MobileInternalDashboardProps) {
  const nextEvent = upcomingEvents[0]

  return (
    <div className="space-y-6 md:hidden">
      <section>
        <p className="mb-1 text-[0.8rem] font-medium text-[var(--color-text-muted)]">Übersicht</p>
        <h1 className="mb-2 text-[2rem] font-bold leading-[1.05] tracking-[-0.035em]">Mein Quartier</h1>
        <p className="mb-0 text-[0.86rem] leading-relaxed text-[var(--color-text-muted)]">
          Räume, Termine und Nachbarschaft an einem Ort.
        </p>
      </section>

      <section aria-labelledby="mobile-quick-actions">
        <h2 id="mobile-quick-actions" className="app-kicker mb-2 pl-1">
          Direkt loslegen
        </h2>
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          {actions.map((action) => {
            const Icon = action.icon

            return (
              <Link
                key={action.href}
                href={action.href}
                className="flex min-h-[58px] items-center gap-3 border-b border-[var(--color-border)] px-3.5 py-2.5 transition-colors last:border-b-0 hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                  <Icon aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9rem] font-semibold leading-tight">{action.label}</span>
                  <span className="mt-0.5 block truncate text-[0.72rem] leading-tight text-[var(--color-text-muted)]">
                    {action.hint}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
              </Link>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="mobile-overview">
        <h2 id="mobile-overview" className="app-kicker mb-2 pl-1">
          Im Überblick
        </h2>
        <div className="grid grid-cols-3 divide-x divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-3.5">
          {[
            { value: activePostsCount, label: 'am Brett', href: '/intern/schwarzes-brett' },
            { value: upcomingEventsCount, label: 'Termine', href: '/intern/kalender' },
            { value: lendItemsCount, label: 'im Verleih', href: '/intern/verleihpool' },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex flex-col items-center justify-center rounded-lg py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)]"
            >
              <span className="text-[1.25rem] font-bold leading-none">{item.value}</span>
              <span className="mt-1 text-[0.65rem] font-medium text-[var(--color-text-muted)]">{item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {nextEvent && (
        <section aria-labelledby="mobile-next-event">
          <div className="mb-2.5 flex items-end justify-between gap-3">
            <div>
              <p className="app-kicker">Als Nächstes</p>
              <h2 id="mobile-next-event" className="mb-0 text-[1.2rem] leading-tight">
                Im Kalender
              </h2>
            </div>
            <Link href="/intern/kalender" className="subtle-link inline-flex min-h-[44px] items-center">
              Alle
            </Link>
          </div>
          <Link
            href="/intern/kalender"
            className="flex min-h-[72px] items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 transition-colors hover:border-[var(--color-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
          >
            <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
              <span className="text-[1.15rem] font-bold leading-none">{formatDate(nextEvent.starts_at, 'dd')}</span>
              <span className="mt-0.5 text-[0.62rem] font-semibold uppercase tracking-wide">
                {formatDate(nextEvent.starts_at, 'MMM')}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.75rem] font-semibold uppercase tracking-[0.04em] text-[var(--color-primary)]">
                {COMMUNITIES[nextEvent.community].name}
              </span>
              <span className="mt-0.5 block line-clamp-2 text-[0.92rem] font-semibold leading-snug">
                {nextEvent.title}
              </span>
              {nextEvent.location && (
                <span className="mt-0.5 block truncate text-[0.72rem] text-[var(--color-text-muted)]">
                  {nextEvent.location}
                </span>
              )}
            </span>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
          </Link>
        </section>
      )}

      <section aria-labelledby="mobile-board">
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div>
            <p className="app-kicker">Nachbarschaft</p>
            <h2 id="mobile-board" className="mb-0 text-[1.2rem] leading-tight">
              Neu auf dem Brett
            </h2>
          </div>
          <Link href="/intern/schwarzes-brett" className="subtle-link inline-flex min-h-[44px] items-center gap-1">
            Alle
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          {recentPosts.length === 0 ? (
            <div className="px-4 py-7 text-center">
              <p className="mb-1 text-[0.9rem] font-semibold">Noch nichts eingetragen</p>
              <p className="mb-4 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">
                Starten Sie den ersten Austausch im Quartier.
              </p>
              <Link href="/intern/schwarzes-brett" className="btn-secondary text-[0.78rem]">
                Eintrag erstellen
              </Link>
            </div>
          ) : (
            recentPosts.slice(0, 4).map((post) => (
              <Link
                key={post.id}
                href="/intern/schwarzes-brett"
                className="flex min-h-[58px] items-center gap-3 border-b border-[var(--color-border)] px-3.5 py-2.5 transition-colors last:border-b-0 hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                  <ClipboardList aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                    <span className="text-[var(--color-primary)]">{typeLabels[post.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{post.category}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[0.86rem] font-semibold">{post.title}</span>
                </span>
                <span className="shrink-0 text-[0.62rem] text-[var(--color-text-muted)]">{formatDate(post.created_at)}</span>
              </Link>
            ))
          )}
        </div>
      </section>

      <section aria-labelledby="mobile-more" className="grid grid-cols-2 gap-3">
        <div>
          <h2 id="mobile-more" className="app-kicker mb-2 pl-1">
            Nachbarschaftshilfe
          </h2>
          <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {recentSkills.length === 0 ? (
              <p className="px-3 py-4 text-[0.75rem] leading-relaxed text-[var(--color-text-muted)]">
                Noch keine Einträge in der Nachbarschaftshilfe.
              </p>
            ) : (
              recentSkills.slice(0, 2).map((skill) => (
                <Link
                  key={skill.id}
                  href="/intern/skills"
                  className="block min-h-[54px] border-b border-[var(--color-border)] px-3 py-2.5 transition-colors last:border-b-0 hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)]"
                >
                  <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.04em] text-[var(--color-primary)]">
                    {skill.type === 'skill-angebot' ? 'Angebot' : 'Gesuch'}
                  </span>
                  <span className="mt-0.5 block line-clamp-2 text-[0.78rem] font-semibold leading-snug">
                    {skill.title}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="app-kicker mb-2 pl-1">Verleih</h2>
          <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {recentLendItems.length === 0 ? (
              <p className="px-3 py-4 text-[0.75rem] leading-relaxed text-[var(--color-text-muted)]">
                Noch keine Dinge eingetragen.
              </p>
            ) : (
              recentLendItems.slice(0, 2).map((item) => (
                <Link
                  key={item.id}
                  href="/intern/verleihpool"
                  className="block min-h-[54px] border-b border-[var(--color-border)] px-3 py-2.5 transition-colors last:border-b-0 hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)]"
                >
                  <span className="block truncate text-[0.78rem] font-semibold">{item.name}</span>
                  <span className="mt-0.5 block text-[0.62rem] text-[var(--color-text-muted)]">
                    {item.category} · {item.available ? 'verfügbar' : 'vergeben'}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
