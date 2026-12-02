import type { ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'

interface FilterBarProps {
  title?: string
  description?: string
  children: ReactNode
  actions?: ReactNode
}

export default function FilterBar({
  title = 'Filter',
  description,
  children,
  actions,
}: FilterBarProps) {
  return (
    <section
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4"
      aria-label={title}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
          </span>
          <div>
            <h2 className="mb-0 text-[0.82rem] font-bold leading-tight">{title}</h2>
            {description && (
              <p className="mb-0 mt-0.5 text-[0.74rem] leading-relaxed text-[var(--color-text-muted)]">
                {description}
              </p>
            )}
          </div>
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
