import Link from 'next/link'
import type { ReactNode } from 'react'

type ButtonLinkVariant = 'primary' | 'secondary' | 'ghost' | 'inverse'
type ButtonLinkSize = 'md' | 'sm'

interface ButtonLinkProps {
  href: string
  children: ReactNode
  variant?: ButtonLinkVariant
  size?: ButtonLinkSize
  className?: string
  external?: boolean
  showArrow?: boolean
}

const base =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 text-center text-[0.95rem] font-semibold leading-none transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]'

const variants: Record<ButtonLinkVariant, string> = {
  primary:
    'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]',
  secondary:
    'border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface-muted)]',
  ghost:
    'text-[var(--color-primary)] hover:bg-[var(--color-surface-muted)]',
  inverse:
    'border border-white/25 bg-white/10 text-white hover:bg-white/20',
}

const sizes: Record<ButtonLinkSize, string> = {
  md: 'px-5 py-3',
  sm: 'min-h-[44px] px-4 py-2 text-[0.85rem]',
}

export default function ButtonLink({
  href,
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  external = false,
  showArrow = false,
}: ButtonLinkProps) {
  const classes = `${base} ${variants[variant]} ${sizes[size]} ${className}`
  const content = (
    <>
      <span>{children}</span>
      {showArrow && (
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14M14 7l5 5-5 5" />
        </svg>
      )}
      {external && <span className="sr-only"> (öffnet in neuem Tab)</span>}
    </>
  )

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {content}
      </a>
    )
  }

  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  )
}
