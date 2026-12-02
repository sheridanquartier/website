import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import Container from '@/components/ui/Container'
import Eyebrow from '@/components/ui/Eyebrow'
import ProjectTag from '@/components/ui/ProjectTag'
import { formatDateLong } from '@/lib/utils/dateFormat'
import { listPublishedBlogPosts } from '@/lib/db/repositories/blog'
import type { BlogPostRow } from '@/lib/db/types'
import { collectAllPages } from '@/app/api/intern/_shared/pagination'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Aktuelles',
  description:
    'Neuigkeiten, Entwicklungen und Einblicke aus Sheridan Park & Junia, wagnisSHARE und WOGENAU im Sheridan Quartier Augsburg.',
  alternates: { canonical: '/neuigkeiten' },
}

export default async function NeuigkeitenPage() {
  let posts: BlogPostRow[] = []

  try {
    posts = await collectAllPages((pagination) => listPublishedBlogPosts(pagination))
  } catch {
    console.error('Neuigkeiten konnten nicht geladen werden.')
  }

  const featuredPost = posts[0]
  const remainingPosts = posts.slice(1)

  return (
    <>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <Container className="py-14 sm:py-20 lg:py-24">
          <Eyebrow className="mb-5">Aktuelles</Eyebrow>
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <h1 className="max-w-[16ch]">Neuigkeiten aus dem Quartier.</h1>
            <p className="mb-0 max-w-[56ch] text-[1.05rem] leading-relaxed text-[var(--color-text-muted)]">
              Beiträge, Entwicklungen und Einblicke aus Sheridan Park & Junia, wagnisSHARE und
              WOGENAU – gesammelt an einem Ort.
            </p>
          </div>
        </Container>
      </section>

      <Container className="py-12 sm:py-16 lg:py-20">
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center">
            <h2 className="mb-2 text-[1.3rem]">Noch keine Beiträge</h2>
            <p className="mb-0 text-[0.92rem] text-[var(--color-text-muted)]">
              Sobald es Neuigkeiten aus den Projekten gibt, erscheinen sie hier.
            </p>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
            {featuredPost && (
              <article>
                <Link
                  href={`/neuigkeiten/${featuredPost.slug}`}
                  className="group block overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2"
                >
                  {featuredPost.image_url && (
                    <div className="relative aspect-[16/10] bg-[var(--color-surface-muted)]">
                      <Image
                        src={featuredPost.image_url}
                        alt={featuredPost.title}
                        fill
                        sizes="(min-width: 1024px) 58vw, 100vw"
                        className="object-cover"
                        priority
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="p-6 sm:p-8">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      <ProjectTag community={featuredPost.community} />
                      <span className="text-[0.78rem] text-[var(--color-text-muted)]">
                        {formatDateLong(featuredPost.published_at ?? featuredPost.created_at)}
                      </span>
                    </div>
                    <h2 className="mb-3 max-w-[22ch] text-[1.8rem] leading-tight transition-colors group-hover:text-[var(--color-accent)] sm:text-[2.1rem]">
                      {featuredPost.title}
                    </h2>
                    {featuredPost.excerpt && (
                      <p className="mb-0 max-w-[58ch] text-[0.98rem] leading-relaxed text-[var(--color-text-muted)]">
                        {featuredPost.excerpt}
                      </p>
                    )}
                  </div>
                </Link>
              </article>
            )}

            <div>
              <h2 className="mb-5 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
                Weitere Beiträge
              </h2>
              {remainingPosts.length > 0 ? (
                <ul className="space-y-4">
                  {remainingPosts.map((post) => (
                    <li key={post.id}>
                      <article>
                        <Link
                          href={`/neuigkeiten/${post.slug}`}
                          className="group flex gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-colors hover:border-[var(--color-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2 sm:p-5"
                        >
                          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--color-surface-muted)] sm:h-28 sm:w-28">
                            {post.image_url ? (
                              <Image
                                src={post.image_url}
                                alt=""
                                fill
                                sizes="112px"
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <span className="flex h-full items-center justify-center text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                                Quartier
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                              <ProjectTag community={post.community} />
                              <span className="text-[0.72rem] text-[var(--color-text-muted)]">
                                {formatDateLong(post.published_at ?? post.created_at)}
                              </span>
                            </div>
                            <h3 className="mb-1 line-clamp-2 text-[1.02rem] leading-snug transition-colors group-hover:text-[var(--color-accent)]">
                              {post.title}
                            </h3>
                            {post.excerpt && (
                              <p className="mb-0 line-clamp-2 text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
                                {post.excerpt}
                              </p>
                            )}
                          </div>
                        </Link>
                      </article>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-5 text-[0.9rem] text-[var(--color-text-muted)]">
                  Weitere Beiträge folgen, sobald sie veröffentlicht sind.
                </p>
              )}
            </div>
          </div>
        )}
      </Container>
    </>
  )
}
