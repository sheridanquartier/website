'use client'

import { useEffect } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

type ToastTone = 'success' | 'error' | 'info'

interface ToastProps {
  message: string
  tone?: ToastTone
  onDismiss?: () => void
  autoDismissMs?: number
}

const toneConfig: Record<
  ToastTone,
  { icon: typeof CheckCircle2; className: string; label: string }
> = {
  success: {
    icon: CheckCircle2,
    className:
      'border-[var(--color-success)] bg-[var(--color-success-soft)] text-[var(--color-success)]',
    label: 'Erfolg',
  },
  error: {
    icon: AlertTriangle,
    className:
      'border-[var(--color-error)] bg-[var(--color-error-soft)] text-[var(--color-error)]',
    label: 'Fehler',
  },
  info: {
    icon: Info,
    className:
      'border-[var(--color-info)] bg-[var(--color-info-soft)] text-[var(--color-info)]',
    label: 'Hinweis',
  },
}

export default function Toast({
  message,
  tone = 'success',
  onDismiss,
  autoDismissMs = 5000,
}: ToastProps) {
  useEffect(() => {
    if (!onDismiss || autoDismissMs <= 0) {
      return
    }

    const timer = window.setTimeout(onDismiss, autoDismissMs)
    return () => window.clearTimeout(timer)
  }, [autoDismissMs, onDismiss])

  const config = toneConfig[tone]
  const Icon = config.icon

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[90] flex items-start gap-3 rounded-xl border px-3.5 py-3 shadow-sm md:inset-x-auto md:bottom-6 md:right-6 md:max-w-sm ${config.className}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <span className="sr-only">{config.label}: </span>
        <p className="mb-0 text-[0.82rem] font-medium leading-relaxed">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
          aria-label="Hinweis schließen"
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
