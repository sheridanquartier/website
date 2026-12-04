import type { Metadata, Viewport } from 'next'
import { Inter, Manrope } from 'next/font/google'
import { cookies } from 'next/headers'
import './globals.css'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'
import { verifyCookie } from '@/lib/auth/cookies'
import PWARegistration from '@/components/PWARegistration'
import InstallPrompt from '@/components/InstallPrompt'
import PublicMobileDock from '@/components/PublicMobileDock'

const headingFont = Manrope({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
  weight: ['500', '600', '700', '800'],
})

const bodyFont = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sheridanquartier.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Sheridan Quartier – Drei Wohnprojekte. Eine Nachbarschaft.',
    template: '%s · Sheridan Quartier',
  },
  description:
    'Gemeinsam wohnen, Ressourcen teilen, Veranstaltungen organisieren und sich gegenseitig unterstützen – mitten im Sheridanpark.',
  applicationName: 'Sheridan Quartier',
  keywords: [
    'Sheridan Quartier',
    'Sheridanpark Augsburg',
    'Sheridan Park & Junia',
    'wagnisSHARE',
    'WOGENAU',
    'Mehrgenerationenwohnen',
    'Genossenschaftliches Wohnen',
    'Nachbarschaft',
  ],
  authors: [{ name: 'Sheridan Quartier' }],
  creator: 'Sheridan Quartier',
  publisher: 'Sheridan Quartier',
  category: 'community',
  alternates: {
    canonical: '/',
    languages: {
      'de-DE': '/',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'de_DE',
    url: '/',
    siteName: 'Sheridan Quartier',
    title: 'Sheridan Quartier – Drei Wohnprojekte. Eine Nachbarschaft.',
    description:
      'Gemeinsam wohnen, Ressourcen teilen, Veranstaltungen organisieren und sich gegenseitig unterstützen – mitten im Sheridanpark.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sheridan Quartier – Drei Wohnprojekte. Eine Nachbarschaft.',
    description:
      'Gemeinsam wohnen, Ressourcen teilen, Veranstaltungen organisieren und sich gegenseitig unterstützen – mitten im Sheridanpark.',
  },
  // TEMPORARY: Global search-engine block (defense in depth with robots.txt
  // and the X-Robots-Tag header set in next.config.js).
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Sheridan Quartier',
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  themeColor: '#344d41',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Cookie serverseitig lesen (HttpOnly-Cookies können nicht von JS gelesen werden)
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('quartier_session')?.value
  const isLoggedIn = sessionToken ? Boolean(await verifyCookie(sessionToken)) : false

  return (
    <html lang="de">
      <body className={`${bodyFont.variable} ${headingFont.variable} antialiased`}>
        <a
          href="#inhalt"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--color-primary)] focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          Zum Inhalt springen
        </a>
        <PWARegistration />
        <Navigation isLoggedIn={isLoggedIn} />
        <main id="inhalt" className="min-h-screen">
          {children}
        </main>
        <Footer />
        <PublicMobileDock isLoggedIn={isLoggedIn} />
        <InstallPrompt />
      </body>
    </html>
  )
}
