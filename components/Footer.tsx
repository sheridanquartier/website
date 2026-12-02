import Link from 'next/link'
import Container from '@/components/ui/Container'

const quickLinks = [
  { href: '/quartier', label: 'Quartier' },
  { href: '/projekte', label: 'Wohnprojekte' },
  { href: '/neuigkeiten', label: 'Aktuelles' },
  { href: '/login', label: 'Bewohnerportal' },
]

const projectLinks = [
  { href: '/projekte/sheridan-junia', label: 'Sheridan Park & Junia' },
  { href: '/projekte/wagnisshare', label: 'wagnisSHARE' },
  { href: '/projekte/wogenau', label: 'WOGENAU' },
]

export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] pb-[calc(6rem+env(safe-area-inset-bottom))] pt-12 md:pb-10">
      <Container>
        <div className="grid gap-10 md:grid-cols-[1.4fr_0.8fr_0.9fr_0.7fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="app-mark" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="text-[0.95rem] font-bold tracking-[-0.02em] text-[var(--color-text)]">
                Sheridan Quartier
              </span>
            </div>
            <p className="mt-4 max-w-[38ch] text-[0.9rem] leading-relaxed text-[var(--color-text-muted)]">
              Drei Wohnprojekte im Augsburger Sheridanpark – verbunden durch gemeinsame Räume,
              geteilte Ressourcen und eine nachbarschaftliche Plattform.
            </p>
          </div>

          <nav aria-label="Footer-Navigation">
            <h2 className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              Entdecken
            </h2>
            <ul className="space-y-1">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex min-h-[44px] items-center text-[0.9rem] text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)] md:min-h-0 md:py-1"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Wohnprojekte">
            <h2 className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              Wohnprojekte
            </h2>
            <ul className="space-y-1">
              {projectLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex min-h-[44px] items-center text-[0.9rem] text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)] md:min-h-0 md:py-1"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Rechtliches">
            <h2 className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              Rechtliches
            </h2>
            <ul className="space-y-1">
              <li>
                <Link
                  href="/impressum"
                  className="flex min-h-[44px] items-center text-[0.9rem] text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)] md:min-h-0 md:py-1"
                >
                  Impressum
                </Link>
              </li>
              <li>
                <Link
                  href="/datenschutz"
                  className="flex min-h-[44px] items-center text-[0.9rem] text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)] md:min-h-0 md:py-1"
                >
                  Datenschutz
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--color-border)] pt-5 text-[0.78rem] text-[var(--color-text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p className="mb-0">© {new Date().getFullYear()} Sheridan Quartier</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Gemeinsam wohnen. Ressourcen teilen.</span>
            <Link
              href="/admin/login"
              className="text-[0.72rem] text-[var(--color-text-muted)] underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--color-text)] hover:decoration-current"
            >
              Projekt-Admin
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  )
}
