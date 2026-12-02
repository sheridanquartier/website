'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ExternalLink, LogOut } from 'lucide-react'
import InternalBottomNav, { internalNavItems } from '@/components/InternalBottomNav'

interface InternalShellProps {
  children: React.ReactNode
}

function getPageMeta(pathname: string) {
  const match = internalNavItems.find((item) =>
    item.href === '/intern/dashboard'
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  )

  if (pathname.endsWith('/gaesteappartement')) {
    return { label: 'Gästeappartement', hint: 'Räume & Buchung' }
  }

  if (pathname.endsWith('/gemeinschaftsraum')) {
    return { label: 'Gemeinschaftsraum', hint: 'Räume & Buchung' }
  }

  if (match) {
    return {
      label: match.label,
      hint: match.href === '/intern/dashboard' ? 'Mein Quartier' : 'Bewohnerbereich',
    }
  }

  return { label: 'Bewohnerbereich', hint: 'Sheridan Quartier' }
}

export default function InternalShell({ children }: InternalShellProps) {
  const pathname = usePathname()
  const page = getPageMeta(pathname)

  return (
    <div data-intern-shell className="min-h-svh bg-[var(--color-bg)] text-[var(--color-text)]">
      <style>{`
        body:has([data-intern-shell]) > header,
        body:has([data-intern-shell]) > nav.app-tabbar,
        body:has([data-intern-shell]) > footer {
          display: none !important;
        }
      `}</style>

      <header className="fixed inset-x-0 top-0 z-[80] border-b border-[var(--color-border)] bg-[var(--color-bg)]/96 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[80rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/intern/dashboard"
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
          >
            <span className="app-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="hidden min-w-0 sm:block">
              <span className="block truncate text-[0.82rem] font-bold leading-tight tracking-[-0.01em]">
                Sheridan Quartier
              </span>
              <span className="block truncate text-[0.68rem] font-medium leading-tight text-[var(--color-text-muted)]">
                Bewohnerbereich
              </span>
            </span>
            <span className="sr-only">Dashboard</span>
          </Link>

          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 md:flex" aria-label="Hauptnavigation Bewohnerbereich">
            {internalNavItems.map((item) => {
              const Icon = item.icon
              const active =
                item.href === '/intern/dashboard'
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-[0.78rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] ${
                    active
                      ? 'bg-[var(--color-surface-muted)] text-[var(--color-primary)]'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" strokeWidth={active ? 2.3 : 1.8} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="ml-auto flex min-w-0 items-center gap-1 md:ml-0">
            <div className="min-w-0 text-right md:hidden">
              <span className="block truncate text-[0.82rem] font-bold leading-tight">{page.label}</span>
              <span className="block truncate text-[0.65rem] font-medium leading-tight text-[var(--color-text-muted)]">
                {page.hint}
              </span>
            </div>
            <Link
              href="/"
              className="ml-1 hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] sm:inline-flex"
              aria-label="Zur öffentlichen Website"
              title="Zur öffentlichen Website"
            >
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-[0.75rem] font-semibold text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                aria-label="Abmelden"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span className="hidden sm:inline">Abmelden</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[80rem] px-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-[calc(4.25rem+env(safe-area-inset-top))] sm:px-6 md:px-8">
        {children}
      </div>

      <InternalBottomNav />
    </div>
  )
}
