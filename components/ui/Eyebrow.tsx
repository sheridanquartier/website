import type { ReactNode } from 'react'

export default function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[var(--color-accent)] ${className}`}
    >
      <span aria-hidden="true" className="h-px w-6 bg-[var(--color-accent-fill)]" />
      {children}
    </span>
  )
}
