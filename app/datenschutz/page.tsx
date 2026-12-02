import type { Metadata } from 'next'
import Container from '@/components/ui/Container'

export const metadata: Metadata = {
  title: 'Datenschutz',
  alternates: { canonical: '/datenschutz' },
}

export default function DatenschutzPage() {
  return (
    <Container size="narrow" className="py-12 sm:py-16 lg:py-24">
      <h1 className="mb-10">Datenschutzerklärung</h1>
      <div className="article-copy space-y-8">
        <div>
          <h2 className="!mt-0">1. Datenschutz auf einen Blick</h2>
          <p>
            Die folgenden Hinweise geben einen einfachen Überblick darüber, was mit Ihren
            personenbezogenen Daten passiert, wenn Sie diese Website besuchen.
          </p>
        </div>
        <div>
          <h2>2. Hosting</h2>
          <p>
            Diese Website wird auf Servern von Vercel Inc. gehostet. Die Server befinden sich in den
            USA und der EU.
          </p>
        </div>
        <div>
          <h2>3. Cookies</h2>
          <p>
            Unsere Internetseiten verwenden Cookies für den internen Bereich. Session-Cookies
            speichern Ihre Authentifizierung und werden beim Abmelden oder nach 7 Tagen
            automatisch gelöscht.
          </p>
        </div>
        <div>
          <h2>4. Ihre Rechte</h2>
          <p>
            Sie haben jederzeit das Recht auf Auskunft über Ihre gespeicherten personenbezogenen
            Daten, Berichtigung unrichtiger Daten, Löschung Ihrer Daten und Widerspruch gegen die
            Verarbeitung.
          </p>
        </div>
        <div>
          <h2>5. Kontakt</h2>
          <p>
            Bei Fragen zum Datenschutz wenden Sie sich bitte an:
            datenschutz@sheridan-quartier.de
          </p>
        </div>
      </div>
    </Container>
  )
}
