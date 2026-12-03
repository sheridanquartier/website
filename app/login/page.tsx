'use client'

import { useState } from 'react'
import Link from 'next/link'
import Container from '@/components/ui/Container'
import Eyebrow from '@/components/ui/Eyebrow'

export default function LoginPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(data.error || 'Anmeldung fehlgeschlagen')
        setLoading(false)
        return
      }

      // Vollständiger Reload, damit die serverseitige Navigation aktualisiert wird.
      window.location.href = '/intern/dashboard'
    } catch {
      setError('Verbindungsfehler. Bitte versuche es erneut.')
      setLoading(false)
    }
  }

  return (
    <Container className="py-12 sm:py-16 lg:py-24">
      <div className="mx-auto grid max-w-5xl gap-8 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm sm:p-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-12 lg:p-12">
        <div>
          <Eyebrow className="mb-5">Bewohnerportal</Eyebrow>
          <h1 className="max-w-[12ch]">Willkommen zurück.</h1>
          <p className="mt-4 max-w-[46ch] text-[1rem] leading-relaxed text-[var(--color-text-muted)]">
            Mit dem gemeinsamen Passwort gelangst du zu Schwarzem Brett, Nachbarschaftshilfe, Verleihpool,
            Kalender und Raumbuchungen.
          </p>
          <p className="mb-0 mt-4 max-w-[46ch] text-[0.9rem] leading-relaxed text-[var(--color-text-muted)]">
            Das Passwort ist nur für Bewohnerinnen und Bewohner gedacht. Wenn du es nicht kennst,
            frag bitte in deiner Hausgemeinschaft nach.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-[0.78rem] font-semibold uppercase tracking-[0.1em] text-[var(--color-text)]"
              >
                Passwort
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input min-h-[52px]"
                placeholder="Passwort eingeben"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--color-error)] bg-[var(--color-error-soft)] px-4 py-3 text-[0.88rem] text-[var(--color-error)]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full min-h-[52px] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Wird geprüft …' : 'Bewohnerportal öffnen'}
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--color-border)] pt-5">
            <p className="mb-2 text-[0.8rem] leading-relaxed text-[var(--color-text-muted)]">
              Der Projekt-Admin meldet sich separat im Admin-Bereich an.
            </p>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center text-[0.85rem] font-semibold text-[var(--color-accent)] hover:text-[var(--color-primary)]"
            >
              Zurück zur Startseite
            </Link>
          </div>
        </div>
      </div>
    </Container>
  )
}
