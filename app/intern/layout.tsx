import type { Metadata } from 'next'
import InternalShell from './_components/InternalShell'

export const metadata: Metadata = {
  title: {
    default: 'Bewohnerbereich',
    template: '%s · Bewohnerbereich · Sheridan Quartier',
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

export default function InternLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <InternalShell>{children}</InternalShell>
}
