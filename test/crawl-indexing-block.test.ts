import { createRequire } from 'node:module'
import { describe, expect, it, vi } from 'vitest'
import robots from '@/app/robots'

// `next/font` loaders are compiled by Next.js and cannot run directly under
// Vitest. The root layout must be importable so its static `metadata` export
// can be asserted without rendering the layout component.
vi.mock('next/font/google', () => ({
  Inter: () => ({ variable: '--font-body', className: 'font-body' }),
  Manrope: () => ({ variable: '--font-heading', className: 'font-heading' }),
}))

import { metadata } from '@/app/layout'

interface NextConfigHeader {
  key: string
  value: string
}

interface NextConfigRule {
  source: string
  headers: NextConfigHeader[]
}

interface NextConfig {
  headers: () => Promise<NextConfigRule[]>
}

const require = createRequire(import.meta.url)
const nextConfig = require('../next.config.js') as NextConfig

describe('temporary global crawler/indexing block', () => {
  it('disallows every user agent from the whole site without advertising a sitemap', () => {
    const result = robots()

    // MetadataRoute.Robots types `rules` as either a single rule or an array,
    // so normalize before indexing to keep the assertion type-safe.
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules]

    expect(rules).toEqual([
      {
        userAgent: '*',
        disallow: '/',
      },
    ])

    // Guard against re-introducing broad allowances or a sitemap that would
    // invite crawlers despite the temporary block.
    const wildcardRule = rules[0] as Record<string, unknown>
    expect(wildcardRule).not.toHaveProperty('allow')
    expect(result).not.toHaveProperty('sitemap')
  })

  it('marks the root metadata as non-indexable and non-followable for all crawlers', () => {
    const robotsMetadata = metadata.robots

    expect(robotsMetadata).toEqual(
      expect.objectContaining({
        index: false,
        follow: false,
        googleBot: expect.objectContaining({
          index: false,
          follow: false,
        }),
      })
    )
  })

  it('sends the X-Robots-Tag block and preserves existing security headers on every path', async () => {
    const rules = await nextConfig.headers()
    const catchAllRule = rules.find((rule) => rule.source === '/:path*')

    expect(catchAllRule, 'expected a catch-all /:path* header rule').toBeDefined()

    const headersByKey = new Map(
      catchAllRule!.headers.map((header) => [header.key.toLowerCase(), header.value])
    )

    function headerValue(name: string): string {
      const value = headersByKey.get(name.toLowerCase())

      expect(value, `expected ${name} header on /:path*`).toBeDefined()

      return value!
    }

    const directives = headerValue('X-Robots-Tag')
      .split(',')
      .map((directive) => directive.trim().toLowerCase())
      .filter(Boolean)

    // Accept either the exact value or any semantically equivalent casing and
    // ordering, as long as every blocking directive is present.
    expect(directives).toEqual(
      expect.arrayContaining(['noindex', 'nofollow', 'noarchive', 'nosnippet'])
    )
    expect(directives).toHaveLength(4)

    // The temporary crawl block must not replace the existing security
    // headers. Parse directive lists so their order is irrelevant.
    const cspDirectives = headerValue('Content-Security-Policy')
      .split(';')
      .map((directive) => directive.trim())
      .filter(Boolean)

    expect(cspDirectives).toEqual(
      expect.arrayContaining([
        "default-src 'self'",
        "frame-ancestors 'none'",
        "object-src 'none'",
      ])
    )

    expect(headerValue('Referrer-Policy').trim()).toBe('strict-origin-when-cross-origin')
    expect(headerValue('X-Content-Type-Options').trim()).toBe('nosniff')
    expect(headerValue('X-Frame-Options').trim()).toBe('DENY')

    const permissionsPolicyDirectives = headerValue('Permissions-Policy')
      .split(',')
      .map((directive) => directive.trim())
      .filter(Boolean)

    expect(permissionsPolicyDirectives).toEqual(
      expect.arrayContaining(['camera=()', 'microphone=()', 'geolocation=()'])
    )

    const hstsDirectives = headerValue('Strict-Transport-Security')
      .split(';')
      .map((directive) => directive.trim().toLowerCase())
      .filter(Boolean)

    expect(hstsDirectives).toEqual(
      expect.arrayContaining(['max-age=31536000', 'includesubdomains', 'preload'])
    )
  })
})
