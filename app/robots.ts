import type { MetadataRoute } from 'next'

/**
 * TEMPORARY: Global crawl/indexing block.
 *
 * Every user agent is disallowed from the entire site, so no sitemap is
 * advertised. This is not access control: protected areas still rely on
 * server-side authentication/authorization. The X-Robots-Tag header and the
 * root metadata provide defense in depth for non-HTML resources and pages.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        disallow: '/',
      },
    ],
  }
}
