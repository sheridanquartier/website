import { MapPin } from 'lucide-react'

export const QUARTIER_MAP_URL =
  'https://www.google.com/maps/d/embed?mid=1Dz434-txDg-1hLHDC7vnuVMrJMy6gJY'
export const QUARTIER_SHARED_MAP_URL =
  'https://www.google.com/maps/d/edit?mid=1Dz434-txDg-1hLHDC7vnuVMrJMy6gJY&usp=sharing'

export const QUARTIER_PROJECTS = [
  {
    id: 'sheridan-junia',
    name: 'Sheridan Park & Junia',
    color: '#2f6fd6',
    colorName: 'Blau',
    address: 'Siegfried-Aufhäuser-Str. 15–19',
  },
  {
    id: 'wagnisshare',
    name: 'wagnisSHARE',
    color: '#d34a42',
    colorName: 'Rot',
    address: 'Siegfried-Aufhäuser-Str. 21–25',
  },
  {
    id: 'wogenau',
    name: 'WOGENAU',
    color: '#3a8b55',
    colorName: 'Grün',
    address: 'Siegfried-Aufhäuser-Str. 26',
  },
] as const

interface QuartierMapProps {
  className?: string
  heightClassName?: string
  loading?: 'eager' | 'lazy'
  showLegend?: boolean
}

export default function QuartierMap({
  className = '',
  heightClassName = 'h-[clamp(20rem,52vh,38rem)]',
  loading = 'lazy',
  showLegend = true,
}: QuartierMapProps) {
  return (
    <figure className={`m-0 ${className}`}>
      <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]">
        <iframe
          src={QUARTIER_MAP_URL}
          title="Quartierskarte Sheridan Quartier mit den drei Wohnprojekten"
          className={`w-full ${heightClassName}`}
          loading={loading}
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      {showLegend && (
        <figcaption className="mt-5">
          <h3 className="mb-3 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
            Kartenlegende
          </h3>
          <ul className="grid gap-2 sm:grid-cols-3">
            {QUARTIER_PROJECTS.map((project) => (
              <li
                key={project.id}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5"
              >
                <span
                  aria-hidden="true"
                  className="mt-1 h-3 w-3 shrink-0 rounded-full ring-2 ring-white"
                  style={{ backgroundColor: project.color }}
                />
                <span className="min-w-0">
                  <span className="block text-[0.82rem] font-semibold text-[var(--color-text)]">
                    {project.colorName}: {project.name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[0.75rem] text-[var(--color-text-muted)]">
                    <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
                    {project.address}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mb-0 mt-3 text-[0.8rem] leading-relaxed text-[var(--color-text-muted)]">
            Zusätzlich markiert die Karte Gästeappartements (A) und Gemeinschaftsräume (R). Ein Klick
            auf einen Pin zeigt weitere Informationen zum jeweiligen Ort.
          </p>
        </figcaption>
      )}
    </figure>
  )
}
