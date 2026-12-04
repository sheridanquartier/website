import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { verifyCookie } from '@/lib/auth/cookies'
import Container from '@/components/ui/Container'
import Section from '@/components/ui/Section'
import Eyebrow from '@/components/ui/Eyebrow'
import ButtonLink from '@/components/ui/ButtonLink'
import ProjectTag from '@/components/ui/ProjectTag'
import QuartierMap from '@/components/QuartierMap'
import AssetLabel from '@/components/ui/AssetLabel'
import { projectAssets } from '@/lib/projectAssets'
import { publicProjects } from '@/lib/publicProjects'

export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default async function HomePage() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('quartier_session')?.value
  const isLoggedIn = sessionToken ? Boolean(await verifyCookie(sessionToken)) : false
  const portalHref = isLoggedIn ? '/intern/dashboard' : '/login'

  return (
    <>
      <section className="overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg)]">
        <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-24">
          <div>
            <Eyebrow className="mb-5">Augsburg · Sheridanpark</Eyebrow>
            <h1 className="max-w-[13ch] text-[var(--color-text)]">
              Drei Wohnprojekte. Eine Nachbarschaft.
            </h1>
            <p className="mt-5 max-w-[56ch] text-[1.08rem] leading-[1.8] text-[var(--color-text-muted)]">
              Gemeinsam wohnen, Ressourcen teilen, Veranstaltungen organisieren und sich gegenseitig
              unterstützen – mitten im Sheridanpark.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink href={portalHref} showArrow>
                {isLoggedIn ? 'Mein Quartier öffnen' : 'Bewohnerportal'}
              </ButtonLink>
              <ButtonLink href="/quartier" variant="secondary">
                Quartier entdecken
              </ButtonLink>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {publicProjects.map((project) => {
              const hero = projectAssets[project.key].hero
              return (
                <div
                  key={project.key}
                  className="relative aspect-[3/4] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]"
                >
                  <Image
                    src={hero.src}
                    alt={hero.alt}
                    fill
                    sizes="(min-width: 1024px) 16vw, 30vw"
                    className="object-cover"
                    loading="eager"
                  />
                  <AssetLabel label={hero.label} compact />
                </div>
              )
            })}
          </div>
        </Container>
      </section>

      <Section
        id="wohnprojekte"
        labelledBy="wohnprojekte-heading"
        className="border-t border-[var(--color-border)]"
      >
        <Container>
          <div className="mb-10 grid gap-4 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <div>
              <Eyebrow className="mb-4">Wohnprojekte</Eyebrow>
              <h2 id="wohnprojekte-heading" className="max-w-[22ch]">
                Drei Wohnprojekte – eine Nachbarschaft.
              </h2>
            </div>
            <p className="mb-0 max-w-[54ch] text-[0.98rem] leading-relaxed text-[var(--color-text-muted)]">
              Sheridan Park &amp; Junia, wagnisSHARE und WOGENAU: drei Projekte mit eigenen Trägern
              und Wohnformen, alle im Sheridanpark.
            </p>
          </div>

          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {publicProjects.map((project) => {
              const assets = projectAssets[project.key]
              return (
                <li key={project.key}>
                  <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors duration-200 hover:border-[var(--color-border-strong)]">
                    <div className="relative aspect-[4/3] bg-[var(--color-surface-muted)]">
                      <Image
                        src={assets.card.src}
                        alt={assets.card.alt}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                      />
                      <AssetLabel label={assets.card.label} />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <ProjectTag community={project.key} />
                      <h3 className="mb-3 mt-4 text-[1.35rem]">{project.title}</h3>
                      <p className="mb-5 text-[0.92rem] leading-relaxed text-[var(--color-text-muted)]">
                        {project.summary}
                      </p>
                      <ul className="mb-6 mt-auto space-y-1 border-t border-[var(--color-border)] pt-4">
                        {project.cardFacts.map((fact, index) => (
                          <li
                            key={fact}
                            className={
                              index === 0
                                ? 'text-[1rem] font-semibold text-[var(--color-text)]'
                                : 'text-[0.82rem] font-medium text-[var(--color-text)]'
                            }
                          >
                            {fact}
                          </li>
                        ))}
                      </ul>
                      <Link
                        href={project.href}
                        className="inline-flex min-h-[44px] items-center gap-2 text-[0.9rem] font-semibold text-[var(--color-accent)] underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--color-primary)] hover:decoration-current"
                      >
                        Projekt ansehen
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
                      </Link>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        </Container>
      </Section>

      <section
        id="orientierung"
        aria-labelledby="orientierung-heading"
        className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-14 sm:py-20 lg:py-24"
      >
        <Container>
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
            <div>
              <Eyebrow className="mb-4">Orientierung</Eyebrow>
              <h2 id="orientierung-heading" className="max-w-[14ch]">
                Das Quartier auf einen Blick.
              </h2>
              <p className="mt-4 max-w-[46ch] text-[0.98rem] leading-relaxed text-[var(--color-text-muted)]">
                Die Karte zeigt die drei Projekte, Gästeappartements und Gemeinschaftsräume im
                Sheridanpark – als schnelle Orientierung für Besuch und Alltag.
              </p>
              <div className="mt-6">
                <ButtonLink href="/quartier" variant="secondary" showArrow>
                  Zur Quartierskarte
                </ButtonLink>
              </div>
            </div>
            <QuartierMap heightClassName="h-[clamp(18rem,45vh,30rem)]" loading="lazy" />
          </div>
        </Container>
      </section>
    </>
  )
}
