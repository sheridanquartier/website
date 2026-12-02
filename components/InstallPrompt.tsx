'use client'

import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const DISMISSED_KEY = 'quartier-install-hint-dismissed'

function isStandaloneMode() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  )
}

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installVisible, setInstallVisible] = useState(false)
  const [iosHintVisible, setIosHintVisible] = useState(false)
  const [dismissed, setDismissed] = useState(true)

  const isIosSafari = useMemo(() => {
    if (typeof window === 'undefined') return false
    const ua = window.navigator.userAgent.toLowerCase()
    const isIos = /iphone|ipad|ipod/.test(ua)
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua)
    return isIos && isSafari
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    setDismissed(window.localStorage.getItem(DISMISSED_KEY) === 'true')
  }, [])

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
      setInstallVisible(true)
    }

    const onAppInstalled = () => {
      setInstallVisible(false)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)

    let iosHintTimer: ReturnType<typeof setTimeout> | undefined
    if (!isStandaloneMode() && isIosSafari && !dismissed) {
      iosHintTimer = setTimeout(() => setIosHintVisible(true), 2800)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
      if (iosHintTimer) clearTimeout(iosHintTimer)
    }
  }, [dismissed, isIosSafari])

  const dismiss = () => {
    setInstallVisible(false)
    setIosHintVisible(false)
    setDismissed(true)
    window.localStorage.setItem(DISMISSED_KEY, 'true')
  }

  if (dismissed || (!installVisible && !iosHintVisible) || isStandaloneMode()) {
    return null
  }

  return (
    <aside
      className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[70] md:hidden"
      aria-live="polite"
      aria-label="Hinweis zur Installation"
    >
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[0.92rem] font-semibold leading-snug text-[var(--color-text)]">
              Quartier-App auf den Startbildschirm
            </p>
            <p className="mb-0 text-[0.8rem] leading-relaxed text-[var(--color-text-muted)]">
              {installVisible
                ? 'Die Seite lässt sich wie eine eigene App öffnen.'
                : 'Auf dem iPhone: Teilen antippen und „Zum Home-Bildschirm“ wählen.'}
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
            aria-label="Installationshinweis schließen"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={dismiss}
            className="min-h-[44px] rounded-full px-4 text-[0.82rem] font-semibold text-[var(--color-text-muted)] hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
          >
            Später
          </button>
          {installVisible && (
            <button
              type="button"
              onClick={async () => {
                if (!installEvent) return
                await installEvent.prompt()
                const choice = await installEvent.userChoice
                if (choice.outcome === 'accepted') {
                  setInstallVisible(false)
                }
              }}
              className="min-h-[44px] rounded-full bg-[var(--color-primary)] px-4 text-[0.82rem] font-semibold text-[var(--color-on-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2"
            >
              Installieren
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
