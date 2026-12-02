import { redirect } from 'next/navigation'
import { CalendarDays } from 'lucide-react'
import { getInternalSession } from '@/lib/auth/internal'
import CalendarView from '@/components/CalendarView'
import type { CommunityId } from '@/lib/constants'
import { listUpcomingEvents } from '@/lib/db/repositories/events'
import { collectAllPages } from '@/app/api/intern/_shared/pagination'

interface Event {
  id: string
  title: string
  description?: string
  location?: string
  starts_at: string
  ends_at?: string
  community: CommunityId
}

export const revalidate = 0 // Immer frische Daten

export default async function KalenderPage() {
  const session = await getInternalSession()

  if (!session) {
    redirect('/login')
  }

  let events: Event[] = []
  let hasError = false

  try {
    const rows = await collectAllPages((pagination) =>
      listUpcomingEvents({ ...pagination, from: new Date() }),
    )

    events = rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description ?? undefined,
      location: row.location ?? undefined,
      starts_at: row.starts_at.toISOString(),
      ends_at: row.ends_at ? row.ends_at.toISOString() : undefined,
      community: row.community,
    }))
  } catch {
    hasError = true
    console.error('Termine konnten nicht geladen werden.')
  }

  const eventCount = events.length

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Gemeinsam planen</p>
            <h1 className="mb-1.5 text-[1.55rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.85rem]">
              Kalender
            </h1>
            <p className="mb-0 max-w-[44rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
              Sehen, was in den Gemeinschaften ansteht, und zwischen Listen- und Monatsansicht wechseln.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2">
            <CalendarDays aria-hidden="true" className="h-4 w-4 text-[var(--color-primary)]" />
            <span className="text-[0.75rem] font-semibold">
              {eventCount} kommende {eventCount === 1 ? 'Termin' : 'Termine'}
            </span>
          </div>
        </div>
      </section>

      {hasError && (
        <p
          role="status"
          className="rounded-lg border border-[var(--color-warning)] bg-[var(--color-warning-soft)] px-3.5 py-2.5 text-[0.82rem] text-[var(--color-warning)]"
        >
          Die Termine konnten gerade nicht vollständig geladen werden. Bitte laden Sie die Seite später erneut.
        </p>
      )}

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-5">
        <CalendarView events={events} viewMode="list" />
      </section>
    </div>
  )
}
