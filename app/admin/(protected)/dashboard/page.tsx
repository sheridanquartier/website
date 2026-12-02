import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Newspaper,
  Package,
} from 'lucide-react'
import { formatDateLong } from '@/lib/utils/dateFormat'
import type { CommunityId } from '@/lib/constants'
import { COMMUNITIES } from '@/lib/constants'
import { getAdminActor } from '@/app/api/admin/_shared/auth'
import { listUpcomingEvents } from '@/lib/db/repositories/events'
import { listBlogPosts } from '@/lib/db/repositories/blog'

export const revalidate = 0

const quickLinks = [
  {
    href: '/admin/schwarzes-brett',
    title: 'Schwarzes Brett',
    description: 'Angebote, Gesuche und Tauschangebote moderieren',
    icon: ClipboardList,
  },
  {
    href: '/admin/kalender',
    title: 'Kalender',
    description: 'Events erstellen und bearbeiten',
    icon: CalendarDays,
  },
  {
    href: '/admin/blog',
    title: 'Blog',
    description: 'Beiträge verfassen und veröffentlichen',
    icon: Newspaper,
  },
  {
    href: '/admin/verleihpool',
    title: 'Verleihpool',
    description: 'Artikel hinzufügen und bearbeiten',
    icon: Package,
  },
]

export default async function AdminDashboardPage() {
  const actor = await getAdminActor()

  if (!actor) {
    redirect('/admin/login')
  }

  const community = actor.access.isSuperadmin ? undefined : actor.community ?? undefined

  const [events, posts] = await Promise.all([
    listUpcomingEvents({ community, from: new Date(), limit: 3 }),
    listBlogPosts({ community, limit: 3 }),
  ])

  const roleName = actor.access.isSuperadmin
    ? 'Superadmin'
    : actor.community
      ? COMMUNITIES[actor.community]?.name
      : 'Admin'

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <p className="app-kicker">Übersicht</p>
        <h1 className="mb-1.5 text-[1.5rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.8rem]">
          Hallo, {roleName}
        </h1>
        <p className="mb-0 max-w-[56ch] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
          Verwalten Sie die Bereiche Ihrer Gemeinschaft. Alle Änderungen wirken sich direkt auf den
          Bewohnerbereich aus.
        </p>
      </section>

      <section aria-labelledby="admin-quick-links">
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <h2 id="admin-quick-links" className="mb-0 text-[1.1rem] leading-tight">
            Bereiche verwalten
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-[84px] items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                  <Icon aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.88rem] font-semibold leading-tight">{item.title}</span>
                  <span className="mt-1 block text-[0.74rem] leading-relaxed text-[var(--color-text-muted)]">
                    {item.description}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5" aria-labelledby="admin-upcoming-events">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="app-kicker">Termine</p>
              <h2 id="admin-upcoming-events" className="mb-0 text-[1.1rem] leading-tight">
                Nächste Events
              </h2>
            </div>
            <Link href="/admin/kalender" className="subtle-link inline-flex min-h-[44px] items-center gap-1">
              Alle
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!events || events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-7 text-center">
              <p className="mb-3 text-[0.82rem] text-[var(--color-text-muted)]">Keine kommenden Events.</p>
              <Link href="/admin/kalender" className="btn-secondary text-[0.78rem]">
                Event erstellen
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {events.map((event) => (
                <li key={event.id} className="py-2.5">
                  <Link
                    href="/admin/kalender"
                    className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                  >
                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                      <span className="text-[0.95rem] font-bold leading-none">
                        {new Date(event.starts_at).toLocaleDateString('de-DE', { day: '2-digit' })}
                      </span>
                      <span className="mt-0.5 text-[0.58rem] font-semibold uppercase">
                        {new Date(event.starts_at).toLocaleDateString('de-DE', { month: 'short' })}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.88rem] font-semibold">{event.title}</span>
                      <span className="mt-0.5 block truncate text-[0.72rem] text-[var(--color-text-muted)]">
                        {COMMUNITIES[event.community as CommunityId]?.name}
                        {event.location ? ` · ${event.location}` : ''}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5" aria-labelledby="admin-recent-posts">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="app-kicker">Redaktion</p>
              <h2 id="admin-recent-posts" className="mb-0 text-[1.1rem] leading-tight">
                Blog-Beiträge
              </h2>
            </div>
            <Link href="/admin/blog" className="subtle-link inline-flex min-h-[44px] items-center gap-1">
              Alle
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!posts || posts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-7 text-center">
              <p className="mb-3 text-[0.82rem] text-[var(--color-text-muted)]">Noch keine Beiträge verfasst.</p>
              <Link href="/admin/blog" className="btn-secondary text-[0.78rem]">
                Ersten Beitrag erstellen
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {posts.map((post) => (
                <li key={post.id} className="py-2.5">
                  <Link
                    href="/admin/blog"
                    className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${
                          post.published
                            ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                            : 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]'
                        }`}
                      >
                        {post.published ? 'Veröffentlicht' : 'Entwurf'}
                      </span>
                      <span className="text-[0.68rem] text-[var(--color-text-muted)]">
                        {post.published_at ? formatDateLong(post.published_at) : formatDateLong(post.created_at)}
                      </span>
                    </span>
                    <span className="mt-1 block text-[0.9rem] font-semibold leading-snug">{post.title}</span>
                    {post.excerpt && (
                      <span className="mt-0.5 block line-clamp-2 text-[0.76rem] leading-relaxed text-[var(--color-text-muted)]">
                        {post.excerpt}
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
  )
}
