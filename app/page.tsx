import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { verifyCookie } from '@/lib/auth/cookies'
import { listPublishedBlogPosts } from '@/lib/db/repositories/blog'
import type { BlogPostRow } from '@/lib/db/types'
import AppIcon from '@/components/AppIcon'
import Container from '@/components/ui/Container'
import Section from '@/components/ui/Section'
import Eyebrow from '@/components/ui/Eyebrow'
import ButtonLink from '@/components/ui/ButtonLink'
import ProjectTag from '@/components/ui/ProjectTag'
import QuartierMap from '@/components/QuartierMap'
import { projectAssets, type ProjectKey } from '@/lib/projectAssets'
import { formatDate } from '@/lib/utils/dateFormat'
import type { CommunityId } from '@/lib/constants'

export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

const projects: {
  key: ProjectKey
  id: CommunityId
  title: string
  summary: string
  facts: string[]
  href: string
}[] = [
  {
    key: 'sheridan-junia',
    id: 'sheridan-junia',
    title: 'Sheridan Park & Junia',
    summary:
      'Drei Häuser in Holzbauweise über einer Tiefgarage – mit Gemeinschaftsraum und Gewerbeeinheiten im Erdgeschoss.',
    facts: ['3 Häuser', 'Holzbau über Tiefgarage', 'Realisierung 2021–2024'],
    href: '/projekte/sheridan-junia',
  },
  {
    key: 'wagnisshare',
    id: 'wagnisshare',
    title: 'wagnisSHARE',
    summary:
      '46 Wohnungen in drei Häusern, bezogen seit April 2026 – mit Werkstatt, Dachgärten, Gemeinschaftsräumen und Gästeapartment.',
    facts: ['46 Wohnungen', '3 Häuser', 'Bezogen seit April 2026'],
    href: '/projekte/wagnisshare',
  },
  {
    key: 'wogenau',
    id: 'wogenau',
    title: 'WOGENAU',
    summary:
      'Zwei Häuser mit vier Geschossen, 55 Wohnungen und über 300 Quadratmetern Gemeinschaftsfläche in Holzbauweise.',
    facts: ['55 Wohnungen', '2 Häuser · 4 Geschosse', 'Fertigstellung voraussichtlich Sommer 2026'],
    href: '/projekte/wogenau',
  },
]

const communityPossibilities = [
  {
    icon: 'rooms' as const,
    title: 'Gemeinschaftsräume',
    text: 'Orte für Treffen, Kurse und gemeinsame Abende – in den Häusern und im Quartier.',
  },
  {
    icon: 'skills' as const,
    title: 'Werkstätten & Kulturschuppen',
    text: 'Teilen, reparieren und voneinander lernen, statt alles selbst besitzen zu müssen.',
  },
  {
    icon: 'home' as const,
    title: 'Dachgärten & Höfe',
    text: 'Gemeinsame Außenflächen zum Gärtnern, Durchatmen und für Begegnung im Alltag.',
  },
  {
    icon: 'people' as const,
    title: 'Gästeapartements',
    text: 'Besuch im Quartier unterbringen, ohne eine Wohnung doppelt vorzuhalten.',
  },
]

const portalTools = [
  'Schwarzes Brett',
  'Skills',
  'Verleihpool',
  'Kalender',
  'Raumbuchungen',
  'Gemeinsame Orientierung',
]

export default async function HomePage() {
  let blogPosts: BlogPostRow[] = []

  try {
    blogPosts = await listPublishedBlogPosts({ limit: 3 })
  } catch {
    console.error('Aktuelle Beiträge konnten nicht geladen werden.')
  }

  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('quartier_session')?.value
  const isLoggedIn = sessionToken ? Boolean(await verifyCookie(sessionToken)) : false
  const portalHref = isLoggedIn ? '/intern/dashboard' : '/login'

  return (
    <>
      <section className="relative overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg)]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_18%,var(--color-surface-muted),transparent_58%)]" />
        <Container className="relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-24">
          <div>
            <Eyebrow className="mb-5">Augsburg · Sheridanpark</Eyebrow>
            <h1 className="max-w-[13ch] text-[var(--color-text)]">
              Drei Wohnprojekte. Eine Nachbarschaft.
            </h1>
            <p className="mt-5 max-w-[56ch] text-[1.08rem] leading-[1.8] text-[var(--color-text-muted)]">
              Gemeinsam wohnen, Ressourcen teilen und Nachbarschaft gestalten – mitten im Augsburger
              Sheridanpark.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink href="/quartier" showArrow>
                Quartier entdecken
              </ButtonLink>
              <ButtonLink href={portalHref} variant="secondary">
                Zum Bewohnerportal
              </ButtonLink>
            </div>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] shadow-sm lg:aspect-[5/4]">
            <Image
              src="/images/Aufmacher.jpg"
              alt="Luftbild des Sheridan Quartiers im Sheridanpark in Augsburg"
              fill
              sizes="(min-width: 1024px) 48vw, 100vw"
              className="object-cover"
              priority
            />
          </div>
        </Container>
      </section>

      <Section id="wohnprojekte" labelledBy="wohnprojekte-heading">
        <Container>
          <div className="mb-10 grid gap-4 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <div>
              <Eyebrow className="mb-4">Wohnprojekte</Eyebrow>
              <h2 id="wohnprojekte-heading" className="max-w-[18ch]">
                Drei Häuserensembles, drei Wege zum gemeinsamen Wohnen.
              </h2>
            </div>
            <p className="mb-0 max-w-[54ch] text-[0.98rem] leading-relaxed text-[var(--color-text-muted)]">
              Unterschiedliche Träger, Wohnformen und Schwerpunkte – gemeinsam ist der Anspruch,
              Nachbarschaft nicht dem Zufall zu überlassen.
            </p>
          </div>

          <ul className="grid gap-6 md:grid-cols-3">
            {projects.map((project) => {
              const assets = projectAssets[project.key]
              return (
                <li key={project.key}>
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm transition-shadow duration-200 hover:shadow-md">
                    <div className="relative aspect-[4/3] bg-[var(--color-surface-muted)]">
                      <Image
                        src={assets.card.src}
                        alt={assets.card.alt}
                        fill
                        sizes="(min-width: 768px) 33vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <ProjectTag community={project.id} />
                      <h3 className="mb-3 mt-4 text-[1.35rem]">{project.title}</h3>
                      <p className="mb-5 text-[0.92rem] leading-relaxed text-[var(--color-text-muted)]">
                        {project.summary}
                      </p>
                      <ul className="mb-6 mt-auto space-y-1 border-t border-[var(--color-border)] pt-4">
                        {project.facts.map((fact) => (
                          <li key={fact} className="text-[0.82rem] font-medium text-[var(--color-text)]">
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

      <section id="aktuelles" aria-labelledby="aktuelles-heading" className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-14 sm:py-20 lg:py-24">
        <Container>
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Eyebrow className="mb-4">Aktuelles</Eyebrow>
              <h2 id="aktuelles-heading" className="max-w-[18ch]">
                Was im Quartier gerade passiert.
              </h2>
            </div>
            <Link
              href="/neuigkeiten"
              className="inline-flex min-h-[44px] items-center gap-2 text-[0.9rem] font-semibold text-[var(--color-accent)] hover:text-[var(--color-primary)]"
            >
              Alle Beiträge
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

          {blogPosts.length > 0 ? (
            <ul className="grid gap-6 md:grid-cols-3">
              {blogPosts.map((post) => (
                <li key={post.id}>
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                    {post.image_url && (
                      <div className="relative aspect-[16/10] bg-[var(--color-surface-muted)]">
                        <Image
                          src={post.image_url}
                          alt={post.title}
                          fill
                          sizes="(min-width: 768px) 33vw, 100vw"
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-6">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <ProjectTag community={post.community} />
                        <span className="text-[0.75rem] text-[var(--color-text-muted)]">
                          {formatDate(post.published_at ?? post.created_at)}
                        </span>
                      </div>
                      <h3 className="mb-2 text-[1.18rem] leading-snug">{post.title}</h3>
                      {post.excerpt && (
                        <p className="mb-4 line-clamp-3 text-[0.9rem] leading-relaxed text-[var(--color-text-muted)]">
                          {post.excerpt}
                        </p>
                      )}
                      <Link
                        href={`/neuigkeiten/${post.slug}`}
                        className="mt-auto inline-flex min-h-[44px] items-center gap-2 text-[0.88rem] font-semibold text-[var(--color-accent)] hover:text-[var(--color-primary)]"
                      >
                        Beitrag lesen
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
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-8 text-center">
              <p className="mb-1 text-[1rem] font-semibold text-[var(--color-text)]">
                Aktuell sind keine Beiträge veröffentlicht.
              </p>
              <p className="mb-0 text-[0.9rem] text-[var(--color-text-muted)]">
                Sobald es Neuigkeiten aus den Projekten gibt, erscheinen sie an dieser Stelle.
              </p>
            </div>
          )}
        </Container>
      </section>

      <Section id="nachbarschaft" labelledBy="nachbarschaft-heading">
        <Container>
          <div className="mb-10 max-w-[62ch]">
            <Eyebrow className="mb-4">Nachbarschaft</Eyebrow>
            <h2 id="nachbarschaft-heading" className="max-w-[18ch]">
              Was gemeinsames Wohnen praktisch macht.
            </h2>
            <p className="mt-4 mb-0 text-[0.98rem] leading-relaxed text-[var(--color-text-muted)]">
              Geteilte Räume und Ressourcen entlasten den Alltag – und schaffen Gelegenheiten,
              einander ohne Umwege zu begegnen.
            </p>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {communityPossibilities.map((item) => (
              <li key={item.title} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                  <AppIcon name={item.icon} className="h-5 w-5" />
                </span>
                <h3 className="mb-2 mt-4 text-[1.02rem]">{item.title}</h3>
                <p className="mb-0 text-[0.88rem] leading-relaxed text-[var(--color-text-muted)]">
                  {item.text}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <section id="orientierung" aria-labelledby="orientierung-heading" className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-14 sm:py-20 lg:py-24">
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

      <Section id="bewohnerportal" labelledBy="bewohnerportal-heading">
        <Container>
          <div className="overflow-hidden rounded-2xl bg-[var(--color-surface-deep)] px-6 py-8 text-[var(--color-text-inverse)] shadow-sm sm:px-10 sm:py-10 lg:px-12">
            <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <p className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[#d8e0d6]">
                  Bewohnerportal
                </p>
                <h2 id="bewohnerportal-heading" className="max-w-[18ch] text-white">
                  Der interne Bereich für den gemeinsamen Alltag.
                </h2>
                <p className="mt-4 max-w-[52ch] text-[0.96rem] leading-relaxed text-white/80">
                  Schwarzes Brett, Skills, Verleihpool, Kalender und Raumbuchungen liegen an einem
                  Ort – damit Absprachen weniger Sucharbeit brauchen.
                </p>
                <div className="mt-6">
                  <ButtonLink href={portalHref} variant="inverse" showArrow>
                    {isLoggedIn ? 'Mein Quartier öffnen' : 'Zum Bewohnerportal'}
                  </ButtonLink>
                </div>
              </div>

              <ul className="grid grid-cols-2 gap-2.5" aria-label="Funktionen im Bewohnerportal">
                {portalTools.map((tool) => (
                  <li
                    key={tool}
                    className="flex min-h-[52px] items-center rounded-xl border border-white/15 bg-white/5 px-4 text-[0.85rem] font-medium text-white/90"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
