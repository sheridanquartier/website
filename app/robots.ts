import type { MetadataRoute } from 'next'

const FALLBACK_SITE_URL = 'https://sheridanquartier.vercel.app'

function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_SITE_URL).replace(/\/+$/, '')
}

/**
 * IMPORTANT: robots.txt is advisory metadata for well-behaved crawlers.
 * It is NOT access control. The internal, admin and API areas are protected by
 * server-side authentication/authorization and must never rely on this file.
 * The disallow rules only keep those areas out of search indexes.
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl()

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/intern/', '/admin/', '/api/', '/login'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
