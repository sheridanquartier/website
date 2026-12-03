'use client'

import { useEffect, useState, useCallback } from 'react'
import { Lightbulb, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import TradeCard from '@/components/TradeCard'
import Modal from '@/components/Modal'
import ImageUpload from '@/components/ImageUpload'
import FilterBar from '@/components/FilterBar'
import Toast from '@/components/Toast'
import { uploadInternalImage } from '@/lib/utils/imageUpload'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'

interface Skill {
  id: string
  title: string
  description: string
  type: 'skill-angebot' | 'skill-gesuch'
  offer?: string | null
  seek?: string | null
  image_url?: string | null
  community: CommunityId
  contact_name: string
  contact_info: string
  expires_at: string
  created_at: string
}

const OWNED_TRADES_KEY = 'quartier_owned_trades'

export default function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [ownedTradeIds, setOwnedTradeIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null)
  const [communityFilter, setCommunityFilter] = useState<string>('alle')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'skill-angebot' as Skill['type'],
    offer: '',
    seek: '',
    community: 'sheridan-junia' as CommunityId,
    contact_name: '',
    contact_info: '',
    expires_days: '90',
  })

  useEffect(() => {
    const stored = window.localStorage.getItem(OWNED_TRADES_KEY)
    if (stored) {
      setOwnedTradeIds(JSON.parse(stored))
    }
  }, [])

  const fetchSkills = useCallback(async () => {
    setLoading(true)

    try {
      const params = new URLSearchParams()

      if (communityFilter !== 'alle') {
        params.set('community', communityFilter)
      }

      const queryString = params.toString()
      const response = await fetch(
        `/api/intern/trades${queryString ? `?${queryString}` : ''}`,
        { cache: 'no-store' }
      )

      if (!response.ok) {
        console.error('Error fetching skills:', response.status)
      } else {
        const data = await response.json()
        setSkills(Array.isArray(data) ? (data as Skill[]) : [])
      }
    } catch (error) {
      console.error('Error fetching skills:', error)
    } finally {
      setLoading(false)
    }
  }, [communityFilter])

  useEffect(() => {
    fetchSkills()
  }, [fetchSkills])

  const persistOwnedTrade = (id: string) => {
    const nextIds = Array.from(new Set([...ownedTradeIds, id]))
    setOwnedTradeIds(nextIds)
    window.localStorage.setItem(OWNED_TRADES_KEY, JSON.stringify(nextIds))
  }

  const removeOwnedTrade = (id: string) => {
    const nextIds = ownedTradeIds.filter((tradeId) => tradeId !== id)
    setOwnedTradeIds(nextIds)
    window.localStorage.setItem(OWNED_TRADES_KEY, JSON.stringify(nextIds))
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'skill-angebot',
      offer: '',
      seek: '',
      community: 'sheridan-junia',
      contact_name: '',
      contact_info: '',
      expires_days: '90',
    })
    setImageFile(null)
    setEditingSkill(null)
    setFormError('')
    setFormSuccess('')
  }

  const openEditModal = (skill: Skill) => {
    setEditingSkill(skill)
    setImageFile(null)
    const expiresDays = Math.max(
      1,
      Math.ceil((new Date(skill.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    )

    setFormData({
      title: skill.title,
      description: skill.description,
      type: skill.type,
      offer: skill.offer || '',
      seek: skill.seek || '',
      community: skill.community,
      contact_name: skill.contact_name,
      contact_info: skill.contact_info,
      expires_days: String(expiresDays),
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setFormSuccess('')

    try {
      let imageUrl: string | null = editingSkill?.image_url || null
      if (imageFile) {
        imageUrl = await uploadInternalImage(imageFile)
      }

      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + parseInt(formData.expires_days, 10))

      const payload = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        offer: formData.type === 'skill-angebot' ? formData.offer : null,
        seek: formData.type === 'skill-gesuch' ? formData.seek : null,
        image_url: imageUrl,
        community: formData.community,
        contact_name: formData.contact_name,
        contact_info: formData.contact_info,
        expires_at: expiresAt.toISOString(),
      }

      const response = await fetch(
        editingSkill ? `/api/intern/trades/${editingSkill.id}` : '/api/intern/trades',
        {
          method: editingSkill ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      if (!response.ok) {
        const data = await response.json()
        setFormError(data.error || 'Fehler beim Speichern des Eintrags')
        return
      }

      if (!editingSkill) {
        const data = await response.json()
        persistOwnedTrade(data.id)
      }

      resetForm()
      setFormSuccess(editingSkill ? 'Eintrag wurde aktualisiert.' : 'Eintrag wurde erstellt.')
      setIsModalOpen(false)
      fetchSkills()
    } catch (error) {
      console.error('Unexpected error:', error)
      setFormError(error instanceof Error ? error.message : 'Ein unerwarteter Fehler ist aufgetreten')
    }
  }

  const handleDelete = async (skillId: string) => {
    if (!confirm('Eintrag wirklich löschen?')) return

    const response = await fetch(`/api/intern/trades/${skillId}`, { method: 'DELETE' })
    if (!response.ok) {
      const data = await response.json()
      alert(data.error || 'Fehler beim Löschen')
      return
    }

    removeOwnedTrade(skillId)
    fetchSkills()
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Wissen teilen</p>
            <h1 className="mb-1.5 text-[1.55rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.85rem]">
              Nachbarschaftshilfe
            </h1>
            <p className="mb-0 max-w-[42rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
              Fähigkeiten anbieten und Unterstützung finden – Wissen teilen und voneinander lernen.
            </p>
          </div>
          <button onClick={() => { resetForm(); setIsModalOpen(true) }} className="btn-primary w-full shrink-0 sm:w-auto">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Neuer Eintrag
          </button>
        </div>
      </section>

      <FilterBar
        title="Nach Gemeinschaft filtern"
        description={loading ? 'Einträge werden geladen …' : `${skills.length} Einträge in dieser Auswahl`}
        actions={
          communityFilter !== 'alle' ? (
            <button
              type="button"
              onClick={() => setCommunityFilter('alle')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[0.75rem] font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Zurücksetzen
            </button>
          ) : null
        }
      >
        <div className="max-w-md">
          <label htmlFor="skill-community-filter" className="mb-1.5 block text-[0.75rem] font-semibold text-[var(--color-text)]">
            Gemeinschaft
          </label>
          <select
            id="skill-community-filter"
            value={communityFilter}
            onChange={(e) => setCommunityFilter(e.target.value)}
            className="input"
          >
            <option value="alle">Alle</option>
            {Object.entries(COMMUNITIES).map(([key, value]) => (
              <option key={key} value={key}>{value.name}</option>
            ))}
          </select>
        </div>
      </FilterBar>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Einträge werden geladen">
          {[0, 1, 2].map((index) => (
            <div key={index} className="animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="mb-3 flex gap-2">
                <div className="h-6 w-24 rounded-full bg-[var(--color-surface-muted)]" />
                <div className="h-6 w-20 rounded-full bg-[var(--color-surface-muted)]" />
              </div>
              <div className="mb-2 h-6 w-4/5 rounded bg-[var(--color-surface-muted)]" />
              <div className="mb-1.5 h-4 w-full rounded bg-[var(--color-surface-muted)]" />
              <div className="mb-1.5 h-4 w-5/6 rounded bg-[var(--color-surface-muted)]" />
              <div className="mt-4 h-4 w-1/2 rounded bg-[var(--color-surface-muted)]" />
            </div>
          ))}
        </div>
      ) : skills.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <Lightbulb aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.2rem] leading-tight">Noch keine passenden Einträge</h2>
          <p className="mx-auto mb-5 max-w-[34rem] text-[0.84rem] leading-relaxed text-[var(--color-text-muted)]">
            Für diese Auswahl ist gerade nichts eingetragen. Zeigen Sie alle Gemeinschaften oder legen Sie direkt einen neuen Eintrag an.
          </p>
          <div className="flex flex-col justify-center gap-2 sm:flex-row">
            <button type="button" onClick={() => setCommunityFilter('alle')} className="btn-secondary">
              Filter zurücksetzen
            </button>
            <button type="button" onClick={() => { resetForm(); setIsModalOpen(true) }} className="btn-primary">
              <Plus aria-hidden="true" className="h-4 w-4" />
              Ersten Eintrag erstellen
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <div key={skill.id} className="space-y-2.5">
              <TradeCard
                title={skill.title}
                description={skill.description}
                type={skill.type}
                offer={skill.offer || undefined}
                seek={skill.seek || undefined}
                imageUrl={skill.image_url}
                community={skill.community}
                contactName={skill.contact_name}
                contactInfo={skill.contact_info}
                expiresAt={skill.expires_at}
                createdAt={skill.created_at}
              />
              {ownedTradeIds.includes(skill.id) && (
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => openEditModal(skill)} className="btn-secondary text-[0.78rem]">
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    Bearbeiten
                  </button>
                  <button onClick={() => handleDelete(skill.id)} className="btn-danger text-[0.78rem]">
                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    Löschen
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm() }}
        title={editingSkill ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--color-error)] bg-[var(--color-error-soft)] px-3.5 py-2.5 text-[0.8rem] text-[var(--color-error)]"
            >
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="skill-title" className="mb-1.5 block text-[0.78rem] font-semibold">Titel *</label>
            <input id="skill-title" type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="input" required />
            <p className="mb-0 mt-1.5 text-[0.72rem] text-[var(--color-text-muted)]">Formulieren Sie kurz, welche Fähigkeit Sie anbieten oder suchen.</p>
          </div>
          <div>
            <label htmlFor="skill-description" className="mb-1.5 block text-[0.78rem] font-semibold">Beschreibung *</label>
            <textarea id="skill-description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input min-h-[120px]" required />
          </div>
          <div>
            <label htmlFor="skill-type" className="mb-1.5 block text-[0.78rem] font-semibold">Art *</label>
            <select id="skill-type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value as Skill['type'] })} className="input" required>
              <option value="skill-angebot">Fähigkeit anbieten</option>
              <option value="skill-gesuch">Unterstützung suchen</option>
            </select>
          </div>

          {formData.type === 'skill-angebot' && (
            <div>
              <label htmlFor="skill-offer" className="mb-1.5 block text-[0.78rem] font-semibold">Ich biete</label>
              <input id="skill-offer" type="text" value={formData.offer} onChange={(e) => setFormData({ ...formData, offer: e.target.value })} className="input" />
            </div>
          )}

          {formData.type === 'skill-gesuch' && (
            <div>
              <label htmlFor="skill-seek" className="mb-1.5 block text-[0.78rem] font-semibold">Ich suche</label>
              <input id="skill-seek" type="text" value={formData.seek} onChange={(e) => setFormData({ ...formData, seek: e.target.value })} className="input" />
            </div>
          )}

          <div>
            <span className="mb-1.5 block text-[0.78rem] font-semibold">Bild (optional)</span>
            <ImageUpload onImageSelect={setImageFile} currentImage={editingSkill?.image_url || null} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="skill-community" className="mb-1.5 block text-[0.78rem] font-semibold">Gemeinschaft *</label>
              <select id="skill-community" value={formData.community} onChange={(e) => setFormData({ ...formData, community: e.target.value as CommunityId })} className="input" required>
                {Object.entries(COMMUNITIES).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="skill-expires" className="mb-1.5 block text-[0.78rem] font-semibold">Gültig für *</label>
              <select id="skill-expires" value={formData.expires_days} onChange={(e) => setFormData({ ...formData, expires_days: e.target.value })} className="input" required>
                <option value="30">30 Tage</option>
                <option value="60">60 Tage</option>
                <option value="90">90 Tage</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="skill-contact-name" className="mb-1.5 block text-[0.78rem] font-semibold">Ihr Name *</label>
              <input id="skill-contact-name" type="text" value={formData.contact_name} onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })} className="input" required />
            </div>
            <div>
              <label htmlFor="skill-contact-info" className="mb-1.5 block text-[0.78rem] font-semibold">Kontakt *</label>
              <input id="skill-contact-info" type="text" value={formData.contact_info} onChange={(e) => setFormData({ ...formData, contact_info: e.target.value })} className="input" required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-[1fr_auto]">
            <button type="submit" className="btn-primary">
              {editingSkill ? 'Aktualisieren' : 'Erstellen'}
            </button>
            <button type="button" onClick={() => { setIsModalOpen(false); resetForm() }} className="btn-secondary">
              Abbrechen
            </button>
          </div>
        </form>
      </Modal>

      {formSuccess && <Toast message={formSuccess} tone="success" onDismiss={() => setFormSuccess('')} />}
    </div>
  )
}
