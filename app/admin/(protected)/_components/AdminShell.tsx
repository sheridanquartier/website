'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CalendarDays,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Newspaper,
  Package,
  ShieldCheck,
} from 'lucide-react'

interface AdminShellProps {
  roleLabel: string
  communityLabel: string
  children: React.ReactNode
}

const adminNavItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/blog', label: 'Blog', icon: Newspaper },
  { href: '/admin/schwarzes-brett', label: 'Schwarzes Brett', icon: ClipboardList },
  { href: '/admin/skills', label: 'Nachbarschaftshilfe', icon: Lightbulb },
  { href: '/admin/verleihpool', label: 'Verleihpool', icon: Package },
  { href: '/admin/kalender', label: 'Kalender', icon: CalendarDays },
]

function isActivePath(pathname: string, href: string) {
  if (href === '/admin/dashboard') {
    return pathname === href
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}

export default function AdminShell({ roleLabel, communityLabel, children }: AdminShellProps) {
  const pathname = usePathname()

  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]/96 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex min-h-14 w-full max-w-[84rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <Link
            href="/admin/dashboard"
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
            aria-label="Administration – Dashboard"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)]">
              <ShieldCheck aria-hidden="true" className="h-[19px] w-[19px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[0.82rem] font-bold leading-tight">Sheridan Quartier</span>
              <span className="block truncate text-[0.68rem] font-medium leading-tight text-[var(--color-text-muted)]">
                Administration
              </span>
            </span>
          </Link>

          <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[0.68rem] font-semibold">
            <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[var(--color-primary)]">
              {roleLabel}
            </span>
            <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[var(--color-text-muted)]">
              {communityLabel}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
              aria-label="Zur öffentlichen Website"
              title="Zur öffentlichen Website"
            >
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </Link>
            <form action="/api/admin/logout" method="POST">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-[0.76rem] font-semibold text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span className="hidden sm:inline">Abmelden</span>
              </button>
            </form>
          </div>
        </div>

        <nav className="mx-auto w-full max-w-[84rem] px-2 pb-2 sm:px-4 lg:px-6" aria-label="Administrationsnavigation">
          <div className="scrollbar-none flex gap-0.5 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
            {adminNavItems.map((item) => {
              const Icon = item.icon
              const active = isActivePath(pathname, item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[0.76rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] ${
                    active
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" strokeWidth={active ? 2.3 : 1.8} />
                  {item.label}
                </Link>
              )
            })}
          </div>
        </nav>
      </header>

      <div className="mx-auto w-full max-w-[84rem] px-4 py-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  )
}
