import type { ReactNode } from 'react'

interface SectionProps {
  children: ReactNode
  id?: string
  className?: string
  labelledBy?: string
}

export default function Section({ children, id, className = '', labelledBy }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`py-14 sm:py-20 lg:py-24 ${className}`}
    >
      {children}
    </section>
  )
}
