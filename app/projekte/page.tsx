import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import Container from '@/components/ui/Container'
import Eyebrow from '@/components/ui/Eyebrow'
import AssetLabel from '@/components/ui/AssetLabel'
import { projectAssets } from '@/lib/projectAssets'
import { publicProjects } from '@/lib/publicProjects'

export const metadata: Metadata = {
  title: 'Wohnprojekte',
  description:
    'Sheridan Park & Junia, wagnisSHARE und WOGENAU: die drei Wohnprojekte im Augsburger Sheridanpark im Überblick.',
  alternates: { canonical: '/projekte' },
}

export default function ProjektePage() {
  return (
    <>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <Container className="py-14 sm:py-20 lg:py-24">
          <Eyebrow className="mb-5">Wohnprojekte</Eyebrow>
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <h1 className="max-w-[16ch]">Drei Projekte. Ein gemeinsames Quartier.</h1>
            <p className="mb-0 max-w-[56ch] text-[1.05rem] leading-relaxed text-[var(--color-text-muted)]">
              Sheridan Park & Junia, wagnisSHARE und WOGENAU verfolgen unterschiedliche Ansätze –
              und teilen doch den Anspruch, Wohnen gemeinschaftlich und ressourcenschonend zu denken.
            </p>
          </div>
        </Container>
      </section>

      <Container className="py-14 sm:py-20 lg:py-24">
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
                      loading="eager"
                    />
                    <AssetLabel label={assets.card.label} />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="mb-3 text-[1.35rem]">{project.title}</h2>
                    <p className="mb-5 text-[0.92rem] leading-relaxed text-[var(--color-text-muted)]">
                      {project.summary}
                    </p>
                    <ul className="mb-6 mt-auto space-y-1 border-t border-[var(--color-border)] pt-4">
                      {project.cardFacts.map((fact) => (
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
    </>
  )
}
