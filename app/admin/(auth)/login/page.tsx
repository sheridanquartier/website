'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'

export default function AdminLoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(data.error || 'Anmeldung fehlgeschlagen')
        setLoading(false)
        return
      }

      // Erfolg - Hard Redirect für vollständigen Page-Reload
      window.location.href = '/admin/dashboard'
    } catch (err) {
      setError('Ein unerwarteter Fehler ist aufgetreten')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-[var(--color-bg)]">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex min-h-14 w-full max-w-[84rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/admin/login"
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
            aria-label="Administration Sheridan Quartier"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)]">
              <ShieldCheck aria-hidden="true" className="h-[19px] w-[19px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[0.82rem] font-bold leading-tight">Sheridan Quartier</span>
              <span className="block truncate text-[0.68rem] font-medium leading-tight text-[var(--color-text-muted)]">
                Administration
              </span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[0.76rem] font-semibold text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Zur Website
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[26rem]">
          <div className="mb-5 text-center">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
              <LockKeyhole aria-hidden="true" className="h-5 w-5" />
            </span>
            <h1 className="mb-1.5 text-[1.5rem] font-bold leading-tight">Admin-Anmeldung</h1>
            <p className="mb-0 text-[0.82rem] leading-relaxed text-[var(--color-text-muted)]">
              Für Community-Admins und Superadmin. Dieser Zugang ist nicht der normale Bewohnerbereich.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
            <div className="space-y-4">
              <div>
                <label htmlFor="username" className="mb-1.5 block text-[0.78rem] font-semibold">
                  Benutzername
                </label>
                <div className="relative">
                  <UserRound aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="input pl-9"
                    placeholder="Admin-Benutzername"
                    required
                    autoFocus
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-[0.78rem] font-semibold">
                  Passwort
                </label>
                <div className="relative">
                  <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input pl-9"
                    placeholder="Passwort"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="rounded-lg border border-[var(--color-error)] bg-[var(--color-error-soft)] px-3.5 py-2.5 text-[0.8rem] text-[var(--color-error)]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? 'Wird angemeldet …' : 'Anmelden'}
              </button>
            </div>
          </form>

          <p className="mb-0 mt-4 text-center text-[0.72rem] leading-relaxed text-[var(--color-text-muted)]">
            Bewohnerinnen und Bewohner nutzen den gemeinsamen Zugang über die Startseite.
          </p>
        </div>
      </main>
    </div>
  )
}
