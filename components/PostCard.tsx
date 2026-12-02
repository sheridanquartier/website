import Image from 'next/image'
import { ArrowLeftRight, CalendarDays, Mail, Search, Tag } from 'lucide-react'
import CommunityBadge from './CommunityBadge'
import { formatDate } from '@/lib/utils/dateFormat'
import type { CommunityId } from '@/lib/constants'

interface PostCardProps {
  title: string
  description: string
  type: 'angebot' | 'gesuch' | 'tausch'
  category: string
  offer?: string | null
  seek?: string | null
  community: CommunityId
  contactName: string
  contactInfo: string
  expiresAt: string
  createdAt: string
  imageUrl?: string | null
}

const typeStyles = {
  angebot: {
    label: 'Angebot',
    icon: Tag,
    className: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  },
  gesuch: {
    label: 'Gesuch',
    icon: Search,
    className: 'bg-[var(--color-info-soft)] text-[var(--color-info)]',
  },
  tausch: {
    label: 'Tauschangebot',
    icon: ArrowLeftRight,
    className: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  },
}

export default function PostCard({
  title,
  description,
  type,
  category,
  offer,
  seek,
  community,
  contactName,
  contactInfo,
  expiresAt,
  createdAt,
  imageUrl,
}: PostCardProps) {
  const typeMeta = typeStyles[type]
  const TypeIcon = typeMeta.icon

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      {imageUrl && (
        <div className="relative h-[170px] w-full bg-[var(--color-surface-muted)]">
          <Image
            src={imageUrl}
            alt={title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
            unoptimized
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <CommunityBadge community={community} size="sm" />
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.64rem] font-semibold uppercase tracking-[0.04em] ${typeMeta.className}`}
          >
            <TypeIcon aria-hidden="true" className="h-3 w-3" />
            {typeMeta.label}
          </span>
          <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[0.64rem] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-muted)]">
            {category}
          </span>
        </div>

        <h3 className="mb-1.5 text-[1.08rem] font-bold leading-snug">{title}</h3>
        <p className="mb-3 line-clamp-3 text-[0.84rem] leading-relaxed text-[var(--color-text-muted)]">
          {description}
        </p>

        {type === 'tausch' && (offer || seek) && (
          <dl className="mb-3 grid gap-2 rounded-lg bg-[var(--color-bg)] p-3">
            {offer && (
              <div>
                <dt className="text-[0.66rem] font-bold uppercase tracking-[0.06em] text-[var(--color-text)]">
                  Ich biete
                </dt>
                <dd className="mb-0 mt-0.5 text-[0.8rem] leading-relaxed text-[var(--color-text-muted)]">
                  {offer}
                </dd>
              </div>
            )}
            {seek && (
              <div>
                <dt className="text-[0.66rem] font-bold uppercase tracking-[0.06em] text-[var(--color-text)]">
                  Ich suche
                </dt>
                <dd className="mb-0 mt-0.5 text-[0.8rem] leading-relaxed text-[var(--color-text-muted)]">
                  {seek}
                </dd>
              </div>
            )}
          </dl>
        )}

        <div className="mt-auto border-t border-[var(--color-border)] pt-3">
          <div className="flex items-start justify-between gap-3">
            <p className="mb-0 flex min-w-0 items-center gap-1.5 text-[0.8rem] font-medium">
              <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" />
              <span className="min-w-0">
                {contactName}
                <span className="block truncate text-[0.74rem] font-normal text-[var(--color-text-muted)]">
                  {contactInfo}
                </span>
              </span>
            </p>
            <span className="shrink-0 text-[0.68rem] text-[var(--color-text-muted)]">{formatDate(createdAt)}</span>
          </div>
          <p className="mb-0 mt-2 flex items-center gap-1.5 text-[0.68rem] text-[var(--color-text-muted)]">
            <CalendarDays aria-hidden="true" className="h-3 w-3 shrink-0" />
            Gültig bis {formatDate(expiresAt)}
          </p>
        </div>
      </div>
    </article>
  )
}
