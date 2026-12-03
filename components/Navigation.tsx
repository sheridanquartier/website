'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronDown, Menu, X } from 'lucide-react'
import { COMMUNITIES } from '@/lib/constants'
import type { CommunityId } from '@/lib/constants'
import MobileAppHeader from '@/components/MobileAppHeader'
import ActiveNavLink from '@/components/ActiveNavLink'

interface NavigationProps {
  isLoggedIn?: boolean
}

const projectLinks = [
  { href: '/projekte/sheridan-junia', label: 'Sheridan Park & Junia' },
  { href: '/projekte/wagnisshare', label: 'wagnisSHARE' },
  { href: '/projekte/wogenau', label: 'WOGENAU' },
]

const navLink =
  'inline-flex min-h-[44px] items-center rounded-full px-3 text-[0.9rem] font-semibold text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]'
const navLinkActive = 'bg-[var(--color-surface-muted)] text-[var(--color-primary)]'

export default function Navigation({ isLoggedIn = false }: NavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [projekteOpen, setProjekteOpen] = useState(false)
  const [communityName, setCommunityName] = useState<string>('')
  const pathname = usePathname()
  const projekteButtonRef = useRef<HTMLButtonElement>(null)

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/')
  const isInternArea = pathname.startsWith('/intern')
  const isAdminArea = pathname.startsWith('/admin')
  const portalHref = isLoggedIn ? '/intern/dashboard' : '/login'

  useEffect(() => {
    setMobileMenuOpen(false)
    setProjekteOpen(false)
  }, [pathname])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
        setProjekteOpen(false)
        projekteButtonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Community-Name für den Admin-Bereich
  useEffect(() => {
    if (!isAdminArea) {
      return
    }

    let active = true

    fetch('/api/admin/content/session', { credentials: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Admin-Sitzung konnte nicht geladen werden')
        }

        return (await response.json()) as {
          community: CommunityId | null
          isSuperadmin: boolean
        }
      })
      .then((data) => {
        if (!active) {
          return
        }

        if (data.isSuperadmin) {
          setCommunityName('Superadmin')
        } else if (data.community && COMMUNITIES[data.community]) {
          setCommunityName(COMMUNITIES[data.community].name)
        } else {
          setCommunityName('')
        }
      })
      .catch(() => {
        if (active) {
          setCommunityName('')
        }
      })

    return () => {
      active = false
    }
  }, [isAdminArea])

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
      })
    } finally {
      window.location.href = '/'
    }
  }

  // Admin-Navigation
  if (isAdminArea) {
    const adminLinks = [
      { href: '/admin/dashboard', label: 'Dashboard', exact: true },
      { href: '/admin/blog', label: 'Blog' },
      { href: '/admin/schwarzes-brett', label: 'Schwarzes Brett' },
      { href: '/admin/skills', label: 'Nachbarschaftshilfe' },
      { href: '/admin/verleihpool', label: 'Verleihpool' },
      { href: '/admin/kalender', label: 'Kalender' },
    ]

    return (
      <nav className="fixed inset-x-0 top-0 z-50 h-[calc(3.5rem+env(safe-area-inset-top))] border-b border-[var(--color-border)] bg-[var(--color-surface)] pt-[env(safe-area-inset-top)] md:h-14 md:pt-0">
        <div className="container-custom h-full">
          <div className="flex h-full items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/" className="whitespace-nowrap text-[0.95rem] font-semibold text-[var(--color-text)]">
                Sheridan Quartier
              </Link>
              <span aria-hidden="true" className="text-[var(--color-border-strong)]">|</span>
              <span className="truncate text-[0.8rem] font-medium text-[var(--color-text-muted)]">
                Admin{communityName ? ` — ${communityName}` : ''}
              </span>
            </div>

            <div className="hidden items-center gap-3 xl:flex">
              <div className="flex items-center gap-1 rounded-full bg-[var(--color-surface-muted)] p-1">
                {adminLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-full px-3 py-2 text-[0.78rem] font-medium transition-colors ${
                      (link.exact ? pathname === link.href : isActive(link.href))
                        ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm'
                        : 'text-[var(--color-text)] hover:text-[var(--color-primary)]'
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  void handleAdminLogout()
                }}
                className="rounded-full px-3 py-2 text-[0.78rem] font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]"
              >
                Abmelden
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="ui-touch rounded-full text-[var(--color-text)] xl:hidden"
              aria-label={mobileMenuOpen ? 'Menü schließen' : 'Menü öffnen'}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuOpen ? 'admin-mobile-menu' : undefined}
            >
              {mobileMenuOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div
              id="admin-mobile-menu"
              className="absolute inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-4 xl:hidden md:top-14"
            >
              <div className="space-y-1">
                {adminLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="flex min-h-[44px] items-center text-[0.9rem] text-[var(--color-text)] hover:text-[var(--color-primary)]"
                  >
                    {link.label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    void handleAdminLogout()
                  }}
                  className="flex min-h-[44px] items-center text-left text-[0.9rem] text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                >
                  Abmelden
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>
    )
  }

  // Interner Bereich: bestehende native Navigation bleibt erhalten.
  if (isInternArea) {
    const internLinks = [
      { href: '/intern/dashboard', label: 'Dashboard' },
      { href: '/intern/schwarzes-brett', label: 'Suchen, anbieten, tauschen' },
      { href: '/intern/skills', label: 'Nachbarschaftshilfe' },
      { href: '/intern/verleihpool', label: 'Verleihpool' },
      { href: '/intern/kalender', label: 'Termine' },
      { href: '/intern/raumbuchungen', label: 'Gemeinschaftsflächen' },
    ]

    return (
      <>
        <MobileAppHeader isLoggedIn={isLoggedIn} />
        <nav className="fixed inset-x-0 top-0 z-50 hidden h-14 border-b border-[var(--color-border)] bg-[var(--color-surface)] md:block">
          <div className="container-custom flex h-full items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-5">
              <Link href="/" className="whitespace-nowrap text-[0.95rem] font-semibold text-[var(--color-text)]">
                Sheridan Quartier
              </Link>
              <div className="flex items-center gap-1">
                {internLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-full px-3 py-2 text-[0.8rem] font-medium transition-colors ${
                      isActive(link.href)
                        ? 'bg-[var(--color-surface-muted)] text-[var(--color-primary)]'
                        : 'text-[var(--color-text)] hover:text-[var(--color-primary)]'
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="min-h-[44px] text-[0.8rem] text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text)]">
                Abmelden
              </button>
            </form>
          </div>
        </nav>
      </>
    )
  }

  // Öffentliche Navigation
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-bg)]">
      <div className="ui-container flex min-h-[4.25rem] items-center justify-between gap-4">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
        >
          <span className="app-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="leading-tight">
            <span className="block text-[0.98rem] font-bold tracking-[-0.02em] text-[var(--color-text)]">
              Sheridan Quartier
            </span>
            <span className="hidden text-[0.7rem] font-medium uppercase tracking-[0.14em] text-[var(--color-text-muted)] sm:block">
              Gemeinsam leben in Augsburg-Pfersee
            </span>
          </span>
          <span className="sr-only">Startseite</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Hauptnavigation">
          <ActiveNavLink href="/quartier" className={navLink} activeClassName={navLinkActive}>
            Quartier
          </ActiveNavLink>

          <div
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setProjekteOpen(false)
              }
            }}
          >
            <button
              ref={projekteButtonRef}
              type="button"
              onClick={() => setProjekteOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  setProjekteOpen(true)
                }
              }}
              className={`${navLink} gap-1 ${isActive('/projekte') ? navLinkActive : ''}`}
              aria-expanded={projekteOpen}
              aria-controls={projekteOpen ? 'projekte-menu' : undefined}
              aria-haspopup="true"
            >
              Wohnprojekte
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 transition-transform duration-200 ${projekteOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {projekteOpen && (
              <div
                id="projekte-menu"
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-lg"
              >
                <Link
                  href="/projekte"
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-[0.9rem] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-surface-muted)]"
                >
                  Alle Wohnprojekte
                </Link>
                <div className="my-1 h-px bg-[var(--color-border)]" />
                {projectLinks.map((project) => (
                  <Link
                    key={project.href}
                    href={project.href}
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-[0.9rem] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                  >
                    {project.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <ActiveNavLink href="/neuigkeiten" className={navLink} activeClassName={navLinkActive}>
            Aktuelles
          </ActiveNavLink>

          <Link
            href={portalHref}
            className="ml-2 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--color-primary)] px-5 text-[0.9rem] font-semibold text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]"
          >
            {isLoggedIn ? 'Mein Quartier' : 'Bewohnerportal'}
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="ui-touch rounded-full text-[var(--color-text)] lg:hidden"
          aria-label={mobileMenuOpen ? 'Menü schließen' : 'Menü öffnen'}
          aria-expanded={mobileMenuOpen}
          aria-controls={mobileMenuOpen ? 'public-mobile-menu' : undefined}
        >
          {mobileMenuOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="public-mobile-menu"
          className="border-t border-[var(--color-border)] bg-[var(--color-surface)] lg:hidden"
        >
          <nav className="ui-container py-4" aria-label="Mobile Hauptnavigation">
            <div className="flex flex-col gap-1">
              <Link href="/quartier" className="flex min-h-[48px] items-center rounded-xl px-3 text-[0.98rem] font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]">
                Quartier
              </Link>
              <div className="py-1">
                <p className="px-3 pb-1 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                  Wohnprojekte
                </p>
                <div className="flex flex-col">
                  <Link href="/projekte" className="flex min-h-[44px] items-center rounded-xl px-5 text-[0.92rem] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-surface-muted)]">
                    Alle Wohnprojekte
                  </Link>
                  {projectLinks.map((project) => (
                    <Link
                      key={project.href}
                      href={project.href}
                      className="flex min-h-[44px] items-center rounded-xl px-5 text-[0.92rem] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                    >
                      {project.label}
                    </Link>
                  ))}
                </div>
              </div>
              <Link href="/neuigkeiten" className="flex min-h-[48px] items-center rounded-xl px-3 text-[0.98rem] font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]">
                Aktuelles
              </Link>
              <Link
                href={portalHref}
                className="mt-2 flex min-h-[48px] items-center justify-center rounded-full bg-[var(--color-primary)] px-5 text-[0.95rem] font-semibold text-[var(--color-on-primary)]"
              >
                {isLoggedIn ? 'Mein Quartier' : 'Bewohnerportal'}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
