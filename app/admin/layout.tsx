import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    default: 'Administration',
    template: '%s · Administration · Sheridan Quartier',
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
}

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div data-admin-shell className="min-h-svh bg-[var(--color-bg)]">
      <style>{`
        body:has([data-admin-shell]) > header,
        body:has([data-admin-shell]) > nav,
        body:has([data-admin-shell]) > footer {
          display: none !important;
        }
      `}</style>
      {children}
    </div>
  )
}
