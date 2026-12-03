import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  DoorOpen,
  Lightbulb,
  Package,
  Sparkles,
} from 'lucide-react'
import MobileInternalDashboard from '@/components/MobileInternalDashboard'
import { getInternalSession } from '@/lib/auth/internal'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'
import { formatDate, formatTime } from '@/lib/utils/dateFormat'
import { listActivePosts } from '@/lib/db/repositories/posts'
import { listUpcomingEvents } from '@/lib/db/repositories/events'
import { listPublishedBlogPosts } from '@/lib/db/repositories/blog'
import { listActiveSkills } from '@/lib/db/repositories/trades'
import { listLendItems } from '@/lib/db/repositories/lend'
import type { BlogPostRow, EventRow, LendItemRow, PostRow, TradeRow } from '@/lib/db/types'
import { collectAllPages } from '@/app/api/intern/_shared/pagination'

export const revalidate = 0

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
  description?: string | null
  location?: string | null
  starts_at: string
  ends_at?: string | null
  community: CommunityId
}

interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt?: string | null
  published_at?: string | null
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

const typeLabels: Record<BoardPost['type'], string> = {
  angebot: 'Angebot',
  gesuch: 'Gesuch',
  tausch: 'Tausch',
}

const skillTypeLabels: Record<SkillItem['type'], string> = {
  'skill-angebot': 'Angebot',
  'skill-gesuch': 'Gesuch',
}

function toBoardPost(row: PostRow): BoardPost {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    category: row.category,
    community: row.community,
    created_at: row.created_at.toISOString(),
    expires_at: row.expires_at.toISOString(),
  }
}

function toEventItem(row: EventRow): EventItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location,
    starts_at: row.starts_at.toISOString(),
    ends_at: row.ends_at ? row.ends_at.toISOString() : null,
    community: row.community,
  }
}

function toBlogPost(row: BlogPostRow): BlogPost {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    published_at: row.published_at ? row.published_at.toISOString() : null,
    community: row.community,
  }
}

function toSkillItem(row: TradeRow): SkillItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type as SkillItem['type'],
    community: row.community,
    created_at: row.created_at.toISOString(),
  }
}

function toLendItem(row: LendItemRow): LendItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    available: row.available,
    community: row.community,
  }
}

async function loadData<T>(
  label: string,
  task: () => Promise<T>,
  fallback: T,
): Promise<{ data: T; failed: boolean }> {
  try {
    return { data: await task(), failed: false }
  } catch {
    console.error(`${label} konnten nicht geladen werden.`)
    return { data: fallback, failed: true }
  }
}

const quickActions = [
  {
    href: '/intern/schwarzes-brett',
    label: 'Schwarzes Brett',
    hint: 'Anbieten, suchen, tauschen',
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
    hint: 'Dinge ausleihen',
    icon: Package,
  },
  {
    href: '/intern/kalender',
    label: 'Kalender',
    hint: 'Termine im Blick',
    icon: CalendarDays,
  },
  {
    href: '/intern/raumbuchungen',
    label: 'Räume',
    hint: 'Flächen & Buchung',
    icon: DoorOpen,
  },
]

export default async function InternDashboardPage() {
  const session = await getInternalSession()

  if (!session) {
    redirect('/login')
  }

  const now = new Date()

  const [postsResult, eventsResult, storiesResult, skillsResult, lendItemsResult] =
    await Promise.all([
      loadData<PostRow[]>(
        'Aktive Beiträge',
        () =>
          collectAllPages((pagination) => listActivePosts({ ...pagination, now })),
        [],
      ),
      loadData<EventRow[]>(
        'Termine',
        () =>
          collectAllPages((pagination) =>
            listUpcomingEvents({ ...pagination, from: now }),
          ),
        [],
      ),
      loadData<BlogPostRow[]>(
        'Neuigkeiten',
        () => listPublishedBlogPosts({ limit: 2 }),
        [],
      ),
      loadData<TradeRow[]>(
        'Skills',
        () =>
          collectAllPages((pagination) => listActiveSkills({ ...pagination, now })),
        [],
      ),
      loadData<LendItemRow[]>(
        'Verleihpool',
        () => collectAllPages((pagination) => listLendItems(pagination)),
        [],
      ),
    ])

  const recentPosts = postsResult.data.slice(0, 4).map(toBoardPost)
  const upcomingEvents = eventsResult.data.slice(0, 3).map(toEventItem)
  const recentStories = storiesResult.data.map(toBlogPost)
  const recentSkills = skillsResult.data.slice(0, 3).map(toSkillItem)
  const recentLendItems = lendItemsResult.data.slice(0, 3).map(toLendItem)

  const activePostsCount = postsResult.data.length
  const upcomingEventsCount = eventsResult.data.length
  const lendItemsCount = lendItemsResult.data.length

  const hasError = [
    postsResult,
    eventsResult,
    storiesResult,
    skillsResult,
    lendItemsResult,
  ].some((result) => result.failed)

  const activeCommunityIds = Array.from(
    new Set([
      ...recentPosts.map((post) => post.community),
      ...upcomingEvents.map((event) => event.community),
      ...recentSkills.map((skill) => skill.community),
      ...recentStories.map((story) => story.community),
    ])
  )

  return (
    <div className="space-y-6 md:space-y-8">
      <MobileInternalDashboard
        activePostsCount={activePostsCount}
        upcomingEventsCount={upcomingEventsCount}
        lendItemsCount={lendItemsCount}
        recentPosts={recentPosts}
        upcomingEvents={upcomingEvents}
        recentSkills={recentSkills}
        recentLendItems={recentLendItems}
      />

      <div className="hidden space-y-6 md:block md:space-y-8">
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 lg:p-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-end">
            <div>
              <span className="eyebrow mb-3">Mein Quartier</span>
              <h1 className="mb-2 max-w-[20ch] text-[2rem] leading-[1.08] sm:text-[2.5rem]">
                Gut ankommen und direkt loslegen.
              </h1>
              <p className="mb-0 max-w-[62ch] text-[0.95rem] leading-[1.7] text-[var(--color-text-muted)]">
                Alle Bereiche des Quartiers an einem Ort: nachbarschaftliche Angebote, Fähigkeiten,
                gemeinsame Dinge, Termine und Räume.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2">
              {[
                { value: activePostsCount, label: 'am Brett', href: '/intern/schwarzes-brett' },
                { value: upcomingEventsCount, label: 'Termine', href: '/intern/kalender' },
                { value: lendItemsCount, label: 'im Verleih', href: '/intern/verleihpool' },
              ].map((stat) => (
                <Link
                  key={stat.label}
                  href={stat.href}
                  className="flex min-h-[64px] flex-col items-center justify-center rounded-lg px-2 text-center transition-colors hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                >
                  <span className="text-[1.35rem] font-bold leading-none">{stat.value}</span>
                  <span className="mt-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                    {stat.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {hasError && (
            <p
              role="status"
              className="mt-5 rounded-lg border border-[var(--color-warning)] bg-[var(--color-warning-soft)] px-4 py-3 text-[0.85rem] text-[var(--color-warning)]"
            >
              Einige Bereiche konnten gerade nicht geladen werden. Bitte laden Sie die Seite später erneut.
            </p>
          )}

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {quickActions.map((action) => {
              const Icon = action.icon

              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex min-h-[76px] items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-3 transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                    <Icon aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.84rem] font-semibold leading-tight">{action.label}</span>
                    <span className="mt-0.5 block text-[0.7rem] leading-tight text-[var(--color-text-muted)]">
                      {action.hint}
                    </span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="app-kicker">Nachbarschaft</p>
                <h2 className="mb-0 text-[1.35rem] leading-tight">Neu auf dem Brett</h2>
              </div>
              <Link href="/intern/schwarzes-brett" className="subtle-link inline-flex min-h-[44px] items-center gap-1">
                Alle ansehen
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentPosts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-8 text-center">
                <p className="mb-1 text-[0.95rem] font-semibold">Noch keine aktiven Einträge</p>
                <p className="mb-4 text-[0.82rem] leading-relaxed text-[var(--color-text-muted)]">
                  Starten Sie den ersten Austausch im Quartier.
                </p>
                <Link href="/intern/schwarzes-brett" className="btn-secondary text-[0.82rem]">
                  Eintrag erstellen
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {recentPosts.map((post) => (
                  <li key={post.id}>
                    <Link
                      href="/intern/schwarzes-brett"
                      className="flex min-h-[64px] flex-col justify-center gap-1 py-3 transition-colors hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                    >
                      <span className="flex flex-wrap items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                        <span className="text-[var(--color-primary)]">{typeLabels[post.type]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{COMMUNITIES[post.community].name}</span>
                        <span className="ml-auto normal-case tracking-normal">{formatDate(post.created_at)}</span>
                      </span>
                      <span className="text-[0.98rem] font-semibold leading-snug">{post.title}</span>
                      <span className="line-clamp-1 text-[0.8rem] text-[var(--color-text-muted)]">
                        {post.description}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="app-kicker">Gemeinsam unterwegs</p>
                <h2 className="mb-0 text-[1.35rem] leading-tight">Nächste Termine</h2>
              </div>
              <Link href="/intern/kalender" className="subtle-link inline-flex min-h-[44px] items-center gap-1">
                Kalender
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-8 text-center">
                <p className="mb-0 text-[0.85rem] text-[var(--color-text-muted)]">
                  Im Moment sind keine kommenden Termine eingetragen.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((event) => (
                  <li key={event.id}>
                    <Link
                      href="/intern/kalender"
                      className="flex min-h-[66px] items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 transition-colors hover:border-[var(--color-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                    >
                      <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                        <span className="text-[1.05rem] font-bold leading-none">{formatDate(event.starts_at, 'dd')}</span>
                        <span className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-wide">
                          {formatDate(event.starts_at, 'MMM')}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.9rem] font-semibold leading-snug">{event.title}</span>
                        <span className="mt-0.5 block truncate text-[0.72rem] text-[var(--color-text-muted)]">
                          {formatTime(event.starts_at)} Uhr
                          {event.location ? ` · ${event.location}` : ''}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="app-kicker">Wissen teilen</p>
                <h2 className="mb-0 text-[1.2rem] leading-tight">Neu in der Nachbarschaftshilfe</h2>
              </div>
              <Link href="/intern/skills" className="subtle-link inline-flex min-h-[44px] items-center">
                Alle
              </Link>
            </div>
            {recentSkills.length === 0 ? (
              <p className="mb-0 text-[0.82rem] leading-relaxed text-[var(--color-text-muted)]">
                Noch keine Einträge. Die Nachbarschaftshilfe wächst mit jedem Beitrag.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {recentSkills.map((skill) => (
                  <li key={skill.id}>
                    <Link
                      href="/intern/skills"
                      className="block min-h-[52px] py-2.5 transition-colors hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                    >
                      <span className="block text-[0.78rem] font-semibold uppercase tracking-[0.05em] text-[var(--color-primary)]">
                        {skillTypeLabels[skill.type]}
                      </span>
                      <span className="mt-0.5 block line-clamp-1 text-[0.88rem] font-semibold">{skill.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="app-kicker">Gemeinsam nutzen</p>
                <h2 className="mb-0 text-[1.2rem] leading-tight">Verleihpool</h2>
              </div>
              <Link href="/intern/verleihpool" className="subtle-link inline-flex min-h-[44px] items-center">
                Alle
              </Link>
            </div>
            {recentLendItems.length === 0 ? (
              <p className="mb-0 text-[0.82rem] leading-relaxed text-[var(--color-text-muted)]">
                Noch keine Dinge im Verleihpool eingetragen.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {recentLendItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href="/intern/verleihpool"
                      className="flex min-h-[52px] items-center justify-between gap-3 py-2.5 transition-colors hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[0.88rem] font-semibold">{item.name}</span>
                        <span className="mt-0.5 block text-[0.7rem] text-[var(--color-text-muted)]">{item.category}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-[var(--color-surface-muted)] px-2 py-0.5 text-[0.65rem] font-semibold text-[var(--color-primary)]">
                        {item.available ? 'verfügbar' : 'vergeben'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="app-kicker">Im Quartier sichtbar</p>
                <h2 className="mb-0 text-[1.2rem] leading-tight">Aus den Projekten</h2>
              </div>
              <Sparkles aria-hidden="true" className="h-4 w-4 text-[var(--color-accent)]" />
            </div>
            <p className="mb-3 text-[0.75rem] leading-relaxed text-[var(--color-text-muted)]">
              Aktivität aus {activeCommunityIds.length} von {Object.keys(COMMUNITIES).length} Gemeinschaften.
            </p>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {activeCommunityIds.length === 0 ? (
                <span className="text-[0.8rem] text-[var(--color-text-muted)]">Noch keine aktiven Projekte sichtbar.</span>
              ) : (
                activeCommunityIds.map((communityId) => (
                  <span
                    key={communityId}
                    className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[0.7rem] font-semibold text-[var(--color-text)]"
                  >
                    {COMMUNITIES[communityId].name}
                  </span>
                ))
              )}
            </div>
            {recentStories.length > 0 && (
              <ul className="space-y-2 border-t border-[var(--color-border)] pt-3">
                {recentStories.map((story) => (
                  <li key={story.id}>
                    <Link
                      href={`/neuigkeiten/${story.slug}`}
                      className="block rounded-lg py-2 transition-colors hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                    >
                      <span className="block line-clamp-2 text-[0.86rem] font-semibold leading-snug">{story.title}</span>
                      {story.published_at && (
                        <span className="mt-1 block text-[0.68rem] text-[var(--color-text-muted)]">
                          {formatDate(story.published_at)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
