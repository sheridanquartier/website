import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import { notFound } from 'next/navigation'
import Container from '@/components/ui/Container'
import Eyebrow from '@/components/ui/Eyebrow'
import ProjectTag from '@/components/ui/ProjectTag'
import { getPublishedBlogPostBySlug } from '@/lib/db/repositories/blog'
import type { BlogPostRow } from '@/lib/db/types'
import { formatDateLong } from '@/lib/utils/dateFormat'

interface PageProps {
  params: Promise<{ slug: string }>
}

export const revalidate = 60

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  let post: BlogPostRow | null = null

  try {
    post = await getPublishedBlogPostBySlug(slug)
  } catch {
    console.error('Beitrag konnte nicht geladen werden.')
  }

  if (!post) {
    return { title: 'Beitrag' }
  }

  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    alternates: { canonical: `/neuigkeiten/${slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt ?? undefined,
      images: post.image_url ? [{ url: post.image_url }] : undefined,
    },
  }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params
  let post: BlogPostRow | null = null

  try {
    post = await getPublishedBlogPostBySlug(slug)
  } catch {
    console.error('Beitrag konnte nicht geladen werden.')
  }

  if (!post) notFound()

  return (
    <>
      <article>
        <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <Container className="py-12 sm:py-16 lg:py-20">
            <Link
              href="/neuigkeiten"
              className="inline-flex min-h-[44px] items-center gap-2 text-[0.85rem] font-semibold text-[var(--color-accent)] hover:text-[var(--color-primary)]"
            >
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
                <path d="M19 12H5M10 7l-5 5 5 5" />
              </svg>
              Alle Neuigkeiten
            </Link>

            <div className="mt-6">
              <Eyebrow className="mb-4">Aus dem Quartier</Eyebrow>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <ProjectTag community={post.community} />
                <span className="text-[0.8rem] text-[var(--color-text-muted)]">
                  {formatDateLong(post.published_at ?? post.created_at)}
                </span>
              </div>
              <h1 className="max-w-[20ch]">{post.title}</h1>
            </div>
          </Container>
        </header>

        {post.image_url && (
          <Container className="pt-8 sm:pt-10">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]">
              <Image
                src={post.image_url}
                alt={post.title}
                fill
                sizes="(min-width: 1280px) 1024px, 100vw"
                className="object-cover"
                priority
                unoptimized
              />
            </div>
          </Container>
        )}

        <Container size="narrow" className="py-10 sm:py-14">
          <div className="article-copy">
            <ReactMarkdown>{post.content}</ReactMarkdown>
          </div>

          <div className="mt-10 border-t border-[var(--color-border)] pt-6">
            <Link
              href="/neuigkeiten"
              className="inline-flex min-h-[44px] items-center gap-2 text-[0.9rem] font-semibold text-[var(--color-accent)] hover:text-[var(--color-primary)]"
            >
              Weitere Neuigkeiten lesen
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
        </Container>
      </article>
    </>
  )
}
