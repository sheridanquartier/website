import { redirect } from 'next/navigation'
import { Package } from 'lucide-react'
import { getInternalSession } from '@/lib/auth/internal'
import LendItemCard from '@/components/LendItemCard'
import { listLendItems } from '@/lib/db/repositories/lend'
import { collectAllPages } from '@/app/api/intern/_shared/pagination'

export const revalidate = 0

export default async function VerleihpoolPage() {
  const session = await getInternalSession()

  if (!session) {
    redirect('/login')
  }

  let items: Awaited<ReturnType<typeof listLendItems>> = []
  let hasError = false

  try {
    items = await collectAllPages((pagination) => listLendItems(pagination))
  } catch {
    hasError = true
    console.error('Verleihpool konnte nicht geladen werden.')
  }

  const itemCount = items.length
  const availableCount = items.filter((item) => item.available).length

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Teilen statt doppelt kaufen</p>
            <h1 className="mb-1.5 text-[1.55rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.85rem]">
              Verleihpool
            </h1>
            <p className="mb-0 max-w-[44rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
              Werkzeuge, Haushaltsgeräte und andere Dinge aus den Gemeinschaften durchsuchen und direkt Kontakt aufnehmen.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2">
            <Package aria-hidden="true" className="h-4 w-4 text-[var(--color-primary)]" />
            <span className="text-[0.75rem] font-semibold">
              {itemCount} {itemCount === 1 ? 'Ding' : 'Dinge'}
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-[var(--color-border)]" />
            <span className="text-[0.75rem] text-[var(--color-text-muted)]">{availableCount} verfügbar</span>
          </div>
        </div>
      </section>

      {hasError && (
        <p
          role="status"
          className="rounded-lg border border-[var(--color-warning)] bg-[var(--color-warning-soft)] px-3.5 py-2.5 text-[0.82rem] text-[var(--color-warning)]"
        >
          Der Verleihpool konnte gerade nicht vollständig geladen werden. Bitte laden Sie die Seite später erneut.
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <Package aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.2rem] leading-tight">Noch keine Dinge im Verleihpool</h2>
          <p className="mx-auto mb-0 max-w-[34rem] text-[0.84rem] leading-relaxed text-[var(--color-text-muted)]">
            Sobald Gegenstände freigegeben werden, erscheinen sie hier gesammelt für das ganze Quartier.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <LendItemCard
              key={item.id}
              name={item.name}
              description={item.description || undefined}
              category={item.category}
              imageUrl={item.image_url}
              community={item.community}
              available={item.available}
              contact={item.contact || undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
