/** @type {import('next').NextConfig} */
const isProduction = process.env.NODE_ENV === 'production'
const scriptSources = ["'self'", "'unsafe-inline'"]

if (!isProduction) {
  // Next.js dev mode relies on eval for hot reloading; production does not.
  scriptSources.push("'unsafe-eval'")
}

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "frame-src 'self' https://www.google.com https://calendar.google.com",
      "object-src 'none'",
      `script-src ${scriptSources.join(' ')}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
    ].join('; '),
  },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
  // TEMPORARY: Global search-engine block for all responses, including
  // non-HTML resources that metadata and robots.txt cannot cover.
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet' },
]

const nextConfig = {
  // Erlaubt lokale Dev-/Playwright-Aufrufe über 127.0.0.1 und localhost.
  // Die Option wirkt nur im Next-Dev-Server; die Produktions-CSP bleibt unberührt.
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  // Statische Bilder aus public/images werden automatisch optimiert
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}

module.exports = nextConfig
