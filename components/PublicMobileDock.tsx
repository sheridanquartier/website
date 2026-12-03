'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, Home, LockKeyhole, Map, Newspaper } from 'lucide-react'
import MobileTabBar from '@/components/MobileTabBar'

interface PublicMobileDockProps {
  isLoggedIn?: boolean
}

export default function PublicMobileDock({ isLoggedIn = false }: PublicMobileDockProps) {
  const pathname = usePathname()

  // Admin und interner Bereich behalten ihre bestehende, native Navigation.
  if (pathname.startsWith('/admin')) return null
  if (pathname.startsWith('/intern')) return <MobileTabBar isLoggedIn={isLoggedIn} />

  const portalHref = isLoggedIn ? '/intern/dashboard' : '/login'
  const tabs = [
    { href: '/', label: 'Start', icon: Home, exact: true },
    { href: '/quartier', label: 'Quartier', icon: Map, exact: false },
    { href: '/projekte', label: 'Projekte', icon: Building2, exact: false },
    { href: '/neuigkeiten', label: 'Aktuelles', icon: Newspaper, exact: false },
    {
      href: portalHref,
      label: 'Portal',
      icon: LockKeyhole,
      exact: true,
      ariaLabel: 'Portal – Bewohnerportal',
    },
  ]

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-[var(--color-border)] bg-[var(--color-surface)] pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      aria-label="Öffentliche Navigation"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`)

          return (
            <li key={tab.label}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                aria-label={tab.ariaLabel ?? tab.label}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-center text-[0.7rem] font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)] ${
                  active
                    ? 'text-[var(--color-primary)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
                }`}
              >
                <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
                <span>{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
