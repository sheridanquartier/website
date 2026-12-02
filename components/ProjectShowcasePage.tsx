import Image from 'next/image'
import Container from '@/components/ui/Container'
import Eyebrow from '@/components/ui/Eyebrow'
import ButtonLink from '@/components/ui/ButtonLink'

interface HighlightItem {
  label: string
  text: string
}

interface FactItem {
  label: string
  value: string
}

interface GalleryItem {
  src: string
  alt: string
}

interface ProjectShowcasePageProps {
  eyebrow: string
  title: string
  subtitle: string
  heroImage: {
    src: string
    alt: string
  }
  address: string
  intro: string[]
  highlights: HighlightItem[]
  facts: FactItem[]
  website: {
    href: string
    label: string
  }
  cta?: {
    title: string
    text: string
    href: string
    label: string
  }
  gallery: GalleryItem[]
}

export default function ProjectShowcasePage({
  eyebrow,
  title,
  subtitle,
  heroImage,
  address,
  intro,
  highlights,
  facts,
  website,
  cta,
  gallery,
}: ProjectShowcasePageProps) {
  return (
    <>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:py-20">
          <div>
            <Eyebrow className="mb-5">{eyebrow}</Eyebrow>
            <h1 className="max-w-[14ch] text-[var(--color-text)]">{title}</h1>
            <p className="mt-5 max-w-[58ch] text-[1.05rem] leading-relaxed text-[var(--color-text-muted)]">
              {subtitle}
            </p>

            <dl className="mt-8 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-4 sm:col-span-2">
                <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
                  Adresse
                </dt>
                <dd className="mt-1 text-[0.95rem] leading-relaxed text-[var(--color-text)]">{address}</dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink href={website.href} external showArrow>
                {website.label}
              </ButtonLink>
              <ButtonLink href="/quartier" variant="secondary">
                Auf der Quartierskarte
              </ButtonLink>
            </div>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] shadow-sm">
            <Image
              src={heroImage.src}
              alt={heroImage.alt}
              fill
              sizes="(min-width: 1024px) 46vw, 100vw"
              className="object-cover"
              priority
            />
          </div>
        </Container>
      </section>

      <Container className="py-14 sm:py-20 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_22rem] lg:gap-14">
          <div>
            <Eyebrow className="mb-4">Projektporträt</Eyebrow>
            <h2 className="mb-5 max-w-[18ch]">Gemeinschaft mit eigener Haltung.</h2>
            <div className="space-y-4">
              {intro.map((paragraph) => (
                <p key={paragraph} className="mb-0 text-[1.02rem] leading-[1.8] text-[var(--color-text)]">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-10">
              <h2 className="mb-5 text-[1.35rem]">Was das Projekt prägt</h2>
              <ul className="grid gap-4 sm:grid-cols-3">
                {highlights.map((item, index) => (
                  <li
                    key={item.label}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[0.8rem] font-bold text-[var(--color-primary)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mb-2 mt-4 text-[1.02rem]">{item.label}</h3>
                    <p className="mb-0 text-[0.9rem] leading-relaxed text-[var(--color-text-muted)]">{item.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="space-y-5">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm">
              <h2 className="mb-4 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
                Steckbrief
              </h2>
              <dl className="space-y-4">
                {facts.map((fact) => (
                  <div key={fact.label} className="border-b border-[var(--color-border)] pb-4 last:border-0 last:pb-0">
                    <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                      {fact.label}
                    </dt>
                    <dd className="mt-1 text-[0.92rem] leading-relaxed text-[var(--color-text)]">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <a
                href={website.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-[0.9rem] font-semibold text-[var(--color-accent)] underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--color-primary)] hover:decoration-current"
              >
                {website.label}
              </a>
            </div>

            {cta && (
              <div className="rounded-2xl bg-[var(--color-surface-deep)] p-6 text-[var(--color-text-inverse)] shadow-sm">
                <p className="mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[#d8e0d6]">
                  Zusatzangebot
                </p>
                <h2 className="mb-2 text-[1.3rem] text-white">{cta.title}</h2>
                <p className="mb-5 text-[0.9rem] leading-relaxed text-white/80">{cta.text}</p>
                <ButtonLink href={cta.href} external variant="inverse">
                  {cta.label}
                </ButtonLink>
              </div>
            )}
          </aside>
        </div>
      </Container>

      {gallery.length > 0 && (
        <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-14 sm:py-20 lg:py-24">
          <Container>
            <Eyebrow className="mb-4">Eindrücke</Eyebrow>
            <h2 className="mb-8 max-w-[16ch]">Bilder aus dem Projekt.</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map((image, index) => (
                <div
                  key={`${image.src}-${index}`}
                  className={`relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] ${
                    index === 0 ? 'aspect-[4/3] sm:col-span-2 lg:col-span-2 lg:aspect-[16/10]' : 'aspect-[4/3]'
                  }`}
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes={index === 0 ? '(min-width: 1024px) 60vw, 100vw' : '(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw'}
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  )
}
