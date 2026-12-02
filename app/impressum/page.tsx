import type { Metadata } from 'next'
import Container from '@/components/ui/Container'

export const metadata: Metadata = {
  title: 'Impressum',
  alternates: { canonical: '/impressum' },
}

export default function ImpressumPage() {
  return (
    <Container size="narrow" className="py-12 sm:py-16 lg:py-24">
      <h1 className="mb-10">Impressum</h1>
      <div className="article-copy space-y-8">
        <div>
          <h2 className="!mt-0">Angaben gemäß § 5 TMG</h2>
          <p>
            Sheridan Quartier Initiative
            <br />
            Rechts der Wertach
            <br />
            86159 Augsburg
          </p>
        </div>
        <div>
          <h2>Kontakt</h2>
          <p>E-Mail: info@sheridan-quartier.de</p>
        </div>
        <div>
          <h2>Haftung für Inhalte</h2>
          <p>
            Als Diensteanbieter sind wir gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten
            nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG sind wir als
            Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde
            Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige
            Tätigkeit hinweisen.
          </p>
        </div>
        <div>
          <h2>Urheberrecht</h2>
          <p>
            Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen
            dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art
            der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen
            Zustimmung des jeweiligen Autors bzw. Erstellers.
          </p>
        </div>
      </div>
    </Container>
  )
}
