import type { MetadataRoute } from 'next'

const FALLBACK_SITE_URL = 'https://sheridanquartier.vercel.app'

function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_SITE_URL).replace(/\/+$/, '')
}

/**
 * Only stable, public and indexable pages are listed here.
 *
 * News article slugs are intentionally omitted: their source is the backend
 * `blog_posts` table, which is not queried at build time just to produce a
 * sitemap. Authenticated areas and API routes are never part of this list.
 */
const PUBLIC_ROUTES: {
  path: string
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
  priority: number
}[] = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/quartier', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/projekte', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/projekte/sheridan-junia', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/projekte/wagnisshare', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/projekte/wogenau', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/neuigkeiten', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/impressum', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/datenschutz', changeFrequency: 'yearly', priority: 0.3 },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl()

  // No lastModified is emitted because the repository has no reliable
  // per-route modification date; omitting it is better than inventing one.
  return PUBLIC_ROUTES.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, `${siteUrl}/`).toString(),
    changeFrequency,
    priority,
  }))
}
