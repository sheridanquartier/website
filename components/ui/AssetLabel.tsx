interface AssetLabelProps {
  label?: string
  compact?: boolean
}

/**
 * Sichtbare Kennzeichnung für Bildassets, etwa Architekturvisualisierungen.
 * Wird nur gerendert, wenn das Asset ein Label trägt.
 */
export default function AssetLabel({ label, compact = false }: AssetLabelProps) {
  if (!label) {
    return null
  }

  return (
    <span
      className={`pointer-events-none absolute z-10 inline-flex items-center whitespace-nowrap rounded-full border border-[var(--color-border-strong)] bg-white/90 font-semibold text-[var(--color-primary)] shadow-sm backdrop-blur-sm ${
        compact
          ? 'left-1.5 top-1.5 px-1.5 py-0.5 text-[0.55rem] tracking-[0.01em]'
          : 'left-3 top-3 px-3 py-1 text-[0.7rem] tracking-[0.02em]'
      }`}
    >
      {label}
    </span>
  )
}
