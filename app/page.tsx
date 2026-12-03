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
import AssetLabel from '@/components/ui/AssetLabel'
import { projectAssets } from '@/lib/projectAssets'
import { publicProjects } from '@/lib/publicProjects'
import { formatDate } from '@/lib/utils/dateFormat'

export const revalidate = 60

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

const everydayFunctions = [
  {
    title: 'Kalender',
    text: 'Termine, Feste und Treffen im Quartier auf einen Blick.',
    icon: 'calendar',
    href: '/intern/kalender',
    internal: true,
  },
  {
    title: 'Raumbuchung',
    text: 'Gemeinschaftsräume und Gästeappartement reservieren.',
    icon: 'rooms',
    href: '/intern/raumbuchungen',
    internal: true,
  },
  {
    title: 'Schwarzes Brett',
    text: 'Angebote, Gesuche und Hinweise aus der Nachbarschaft.',
    icon: 'board',
    href: '/intern/schwarzes-brett',
    internal: true,
  },
  {
    title: 'Verleihpool',
    text: 'Werkzeuge und Dinge teilen, statt doppelt zu kaufen.',
    icon: 'lend',
    href: '/intern/verleihpool',
    internal: true,
  },
  {
    title: 'Nachbarschaftshilfe',
    text: 'Fähigkeiten und Unterstützung im Alltag finden.',
    icon: 'people',
    href: '/intern/skills',
    internal: true,
  },
  {
    title: 'Quartierskarte',
    text: 'Orte, Projekte und Wege im Sheridanpark entdecken.',
    icon: 'map',
    href: '/quartier',
    internal: false,
  },
] as const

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

      <section
        id="aktuelles"
        aria-labelledby="aktuelles-heading"
        className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-14 sm:py-20 lg:py-24"
      >
        <Container>
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Eyebrow className="mb-4">Aktuell im Quartier</Eyebrow>
              <h2 id="aktuelles-heading" className="max-w-[18ch]">
                Was in unserer Nachbarschaft passiert.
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
                Neue Beiträge erscheinen hier, sobald es etwas aus den Projekten zu berichten gibt.
              </p>
            </div>
          )}
        </Container>
      </section>

      <Section id="alltag" labelledBy="alltag-heading">
        <Container>
          <div className="mb-10 max-w-[62ch]">
            <Eyebrow className="mb-4">Unser gemeinsamer Alltag</Eyebrow>
            <h2 id="alltag-heading" className="max-w-[22ch]">
              Alles Wichtige für unseren gemeinsamen Alltag.
            </h2>
            <p className="mt-4 mb-0 text-[0.98rem] leading-relaxed text-[var(--color-text-muted)]">
              Termine, Räume, Ausleihe und gegenseitige Hilfe: Die wichtigsten Funktionen liegen an
              einem Ort – im Bewohnerportal.
            </p>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {everydayFunctions.map((item) => {
              const href = item.internal ? (isLoggedIn ? item.href : '/login') : item.href

              return (
                <li key={item.title}>
                  <Link
                    href={href}
                    className="group flex min-h-[88px] items-start gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-colors hover:border-[var(--color-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                      <AppIcon name={item.icon} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-[1rem] font-semibold text-[var(--color-text)]">
                        {item.title}
                        <svg
                          aria-hidden="true"
                          className="h-4 w-4 text-[var(--color-accent)] opacity-0 transition-opacity group-hover:opacity-100"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14M14 7l5 5-5 5" />
                        </svg>
                      </span>
                      <span className="mt-1 block text-[0.86rem] leading-relaxed text-[var(--color-text-muted)]">
                        {item.text}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>

          <div className="mt-8">
            <ButtonLink href={portalHref} showArrow>
              {isLoggedIn ? 'Mein Quartier öffnen' : 'Zum Bewohnerportal'}
            </ButtonLink>
          </div>
        </Container>
      </Section>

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
