import { COMMUNITIES, type CommunityId } from '@/lib/constants'

/**
 * Projekt-Kennzeichnung für öffentliche Inhalte.
 *
 * Die Farbpunkte entsprechen bewusst der Kartensemantik im Quartierplan.
 * Der Projektname steht immer zusätzlich als Text daneben, damit die
 * Information nicht allein über Farbe transportiert wird.
 */
const projectColors: Record<CommunityId, string> = {
  'sheridan-junia': '#2f6fd6',
  wagnisshare: '#d34a42',
  wogenau: '#3a8b55',
}

export default function ProjectTag({ community }: { community: CommunityId }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 text-[0.72rem] font-semibold tracking-[0.02em] text-[var(--color-text)]">
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: projectColors[community] }}
      />
      {COMMUNITIES[community].name}
    </span>
  )
}
