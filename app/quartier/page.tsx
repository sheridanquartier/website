import type { Metadata } from 'next'
import Container from '@/components/ui/Container'
import Eyebrow from '@/components/ui/Eyebrow'
import ButtonLink from '@/components/ui/ButtonLink'
import QuartierMap, { QUARTIER_SHARED_MAP_URL, QUARTIER_PROJECTS } from '@/components/QuartierMap'

export const metadata: Metadata = {
  title: 'Quartier',
  description:
    'Quartierskarte des Sheridan Quartiers in Augsburg: Sheridan Park & Junia, wagnisSHARE und WOGENAU, Gästeappartements und Gemeinschaftsräume.',
  alternates: { canonical: '/quartier' },
}

export default function QuartierPage() {
  return (
    <>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <Container className="py-14 sm:py-20 lg:py-24">
          <Eyebrow className="mb-5">Quartier</Eyebrow>
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <h1 className="max-w-[16ch]">Das Quartier auf einen Blick.</h1>
            <p className="mb-0 max-w-[56ch] text-[1.05rem] leading-relaxed text-[var(--color-text-muted)]">
              Die Karte zeigt die drei Projekte im Sheridan Quartier farblich hervorgehoben.
              Zusätzlich markiert sie Gästeappartements und Gemeinschaftsräume.
            </p>
          </div>
        </Container>
      </section>

      <Container className="py-10 sm:py-14 lg:py-20">
        <QuartierMap loading="eager" heightClassName="h-[clamp(22rem,60vh,40rem)]" />

        <div className="mt-10 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
            <h2 className="mb-4 text-[1.3rem]">Was die Karte zeigt</h2>
            <ul className="space-y-4">
              {QUARTIER_PROJECTS.map((project) => (
                <li key={project.id} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-3 w-3 shrink-0 rounded-full ring-2 ring-white"
                    style={{ backgroundColor: project.color }}
                  />
                  <span>
                    <span className="block text-[0.92rem] font-semibold text-[var(--color-text)]">
                      {project.name}
                    </span>
                    <span className="mt-0.5 block text-[0.82rem] text-[var(--color-text-muted)]">
                      {project.colorName} markiert · {project.address}
                    </span>
                  </span>
                </li>
              ))}
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--color-surface-muted)] text-[0.7rem] font-bold text-[var(--color-primary)]">
                  A
                </span>
                <span>
                  <span className="block text-[0.92rem] font-semibold text-[var(--color-text)]">
                    Gästeappartements
                  </span>
                  <span className="mt-0.5 block text-[0.82rem] text-[var(--color-text-muted)]">
                    Unterkünfte für Besuch im Quartier
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--color-surface-muted)] text-[0.7rem] font-bold text-[var(--color-primary)]">
                  R
                </span>
                <span>
                  <span className="block text-[0.92rem] font-semibold text-[var(--color-text)]">
                    Gemeinschaftsräume
                  </span>
                  <span className="mt-0.5 block text-[0.82rem] text-[var(--color-text-muted)]">
                    Orte für Begegnung und gemeinsame Termine
                  </span>
                </span>
              </li>
            </ul>
          </div>

          <aside className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-6 sm:p-8">
            <h2 className="mb-3 text-[1.3rem]">Karte direkt öffnen</h2>
            <p className="mb-5 text-[0.92rem] leading-relaxed text-[var(--color-text-muted)]">
              Du kannst die Karte auch in Google Maps vergrößern und dort weiter navigieren.
            </p>
            <div className="flex flex-col gap-3">
              <ButtonLink href={QUARTIER_SHARED_MAP_URL} external variant="primary">
                In Google Maps öffnen
              </ButtonLink>
              <ButtonLink href="/projekte" variant="secondary">
                Wohnprojekte entdecken
              </ButtonLink>
            </div>
          </aside>
        </div>
      </Container>
    </>
  )
}
