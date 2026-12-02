import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Info,
  Mail,
  MapPin,
  ShowerHead,
  Wifi,
  BedDouble,
  Coffee,
  AlertTriangle,
} from 'lucide-react'

const bookingSteps = [
  'Prüfen Sie im Kalender, ob die gewünschten Tage frei sind.',
  'Senden Sie eine E-Mail mit Ihrem Buchungswunsch.',
  'Warten Sie auf die Bestätigung per E-Mail.',
]

export default function GaesteappartementPage() {
  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <Link
          href="/intern/raumbuchungen"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg text-[0.8rem] font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Zurück zu den Räumen
        </Link>
      </div>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <p className="app-kicker">Sheridan Park & Junia</p>
        <h1 className="mb-1.5 text-[1.55rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.85rem]">
          Gästeappartement
        </h1>
        <p className="mb-0 max-w-[58ch] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
          Unterkunft für bis zu vier Gäste mit Bad, Schlafsofa, Hochbett und WLAN.
          Die Buchung erfolgt weiterhin per E-Mail an das OrgaTeam.
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="relative h-[240px] w-full bg-[var(--color-surface-muted)] sm:h-[360px]">
          <Image
            src="/images/SheridanParkUndJunia/IMG_9667_hero.jpg"
            alt="Gästeappartement innen"
            fill
            sizes="(min-width: 1024px) 60rem, 100vw"
            className="object-cover"
            priority
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5 p-1.5">
          {[
            { src: '/images/SheridanParkUndJunia/IMG_9665_gallery.jpg', alt: 'Gästeappartement Bad' },
            { src: '/images/SheridanParkUndJunia/IMG_8499_gallery.jpg', alt: 'Gästeappartement von außen mit Garten' },
            { src: '/images/SheridanParkUndJunia/IMG_9669_gallery.jpg', alt: 'Gästeappartement Garten' },
          ].map((image) => (
            <div key={image.src} className="relative h-[92px] w-full overflow-hidden rounded-lg bg-[var(--color-surface-muted)] sm:h-[150px]">
              <Image src={image.src} alt={image.alt} fill sizes="33vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5" aria-labelledby="verfuegbarkeit">
        <div className="mb-3 flex items-center gap-2">
          <CalendarDays aria-hidden="true" className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 id="verfuegbarkeit" className="mb-0 text-[1.1rem] leading-tight">Verfügbarkeit</h2>
        </div>
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)]">
          <iframe
            src="https://calendar.google.com/calendar/embed?height=600&wkst=1&ctz=Europe%2FBerlin&showPrint=0&showTitle=0&showTabs=0&showCalendars=0&showTz=0&src=262d2e4f6258cf93aa80728074815d5447da2d3a22e39f6fb869c7596d1c8e0a%40group.calendar.google.com&color=%23f09300"
            title="Belegungskalender des Gästeappartements"
            className="h-[420px] w-full border-0 sm:h-[520px]"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5" aria-labelledby="buchungsablauf">
        <h2 id="buchungsablauf" className="mb-3 text-[1.1rem] leading-tight">Buchungsablauf</h2>
        <ol className="grid gap-2.5 sm:grid-cols-3">
          {bookingSteps.map((step, index) => (
            <li key={step} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
              <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-[0.75rem] font-bold text-[var(--color-on-primary)]">
                {index + 1}
              </span>
              <p className="mb-0 text-[0.82rem] leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5" aria-labelledby="buchungsanfrage">
        <div className="mb-2 flex items-center gap-2">
          <Mail aria-hidden="true" className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 id="buchungsanfrage" className="mb-0 text-[1.1rem] leading-tight">Buchungsanfrage per E-Mail</h2>
        </div>
        <p className="mb-2 text-[0.82rem] leading-relaxed text-[var(--color-text-muted)]">
          Senden Sie Ihre Buchungsanfrage mit folgenden Angaben:
        </p>
        <ul className="mb-3 grid gap-1.5 text-[0.82rem] leading-relaxed sm:grid-cols-3">
          <li className="flex items-start gap-1.5"><CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />Zeitraum von wann bis wann</li>
          <li className="flex items-start gap-1.5"><CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />Anzahl der Personen</li>
          <li className="flex items-start gap-1.5"><CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />Ihre Kontaktdaten</li>
        </ul>
        <a
          href="mailto:spuj.gaesteappartement@gmail.com"
          className="btn-primary inline-flex"
        >
          <Mail aria-hidden="true" className="h-4 w-4" />
          spuj.gaesteappartement@gmail.com
        </a>
        <p className="mb-0 mt-2 text-[0.7rem] text-[var(--color-text-muted)]">
          Die Buchung wird erst mit der Bestätigung per E-Mail verbindlich.
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5" aria-labelledby="kosten">
        <h2 id="kosten" className="mb-3 text-[1.1rem] leading-tight">Kosten</h2>
        <dl className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
            <dt className="text-[0.72rem] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">Übernachtung</dt>
            <dd className="mb-0 mt-1 text-[1.2rem] font-bold">30 € <span className="text-[0.8rem] font-medium text-[var(--color-text-muted)]">pro Nacht</span></dd>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
            <dt className="text-[0.72rem] font-semibold uppercase tracking-[0.05em] text-[var(--color-text-muted)]">Reinigung</dt>
            <dd className="mb-0 mt-1 text-[1.2rem] font-bold">30 € <span className="text-[0.8rem] font-medium text-[var(--color-text-muted)]">einmalig pro Aufenthalt</span></dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5" aria-labelledby="ausstattung">
        <h2 id="ausstattung" className="mb-3 text-[1.1rem] leading-tight">Ausstattung</h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {[
            {
              icon: BedDouble,
              title: 'Schlafbereich',
              items: ['Großes Schlafsofa für 2 Personen', 'Hochbett für 2 weitere Personen', 'Bettlaken vorhanden', 'Kleiderschrank', 'Tisch mit 2 Stühlen'],
            },
            {
              icon: ShowerHead,
              title: 'Badezimmer',
              items: ['Dusche/WC'],
            },
            {
              icon: Coffee,
              title: 'Verpflegung',
              items: ['Wasserkocher', 'Kleiner Kühlschrank', '2 Tassen und 2 Gläser'],
            },
            {
              icon: Wifi,
              title: 'Sonstiges',
              items: ['Kostenfreies WLAN'],
            },
          ].map((group) => {
            const Icon = group.icon

            return (
              <div key={group.title} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
                <h3 className="mb-2 flex items-center gap-1.5 text-[0.86rem] font-bold">
                  <Icon aria-hidden="true" className="h-4 w-4 text-[var(--color-primary)]" />
                  {group.title}
                </h3>
                <ul className="space-y-1 text-[0.8rem] leading-relaxed text-[var(--color-text-muted)]">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-[var(--color-warning)] bg-[var(--color-warning-soft)] p-4" aria-labelledby="mitbringen">
          <h2 id="mitbringen" className="mb-2 flex items-center gap-1.5 text-[0.9rem] font-bold text-[var(--color-warning)]">
            <AlertTriangle aria-hidden="true" className="h-4 w-4" />
            Bitte mitbringen
          </h2>
          <ul className="space-y-1 text-[0.8rem] leading-relaxed text-[var(--color-warning)]">
            <li>Bettwäsche</li>
            <li>Handtücher</li>
          </ul>
        </section>

        <section className="rounded-xl border border-[var(--color-info)] bg-[var(--color-info-soft)] p-4" aria-labelledby="hinweise">
          <h2 id="hinweise" className="mb-2 flex items-center gap-1.5 text-[0.9rem] font-bold text-[var(--color-info)]">
            <Info aria-hidden="true" className="h-4 w-4" />
            Wichtige Hinweise
          </h2>
          <ul className="space-y-1 text-[0.8rem] leading-relaxed text-[var(--color-info)]">
            <li>Bitte hinterlassen Sie das Appartement sauber und aufgeräumt.</li>
            <li>Beachten Sie die Nutzungsordnung.</li>
            <li>Die Schlüsselübergabe erfolgt nach Absprache.</li>
            <li>Bei Schäden oder Problemen informieren Sie das OrgaTeam Gästeappartement.</li>
          </ul>
        </section>
      </div>
    </div>
  )
}
