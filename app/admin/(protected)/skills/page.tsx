'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Lightbulb,
  Loader2,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react'
import Modal from '@/components/Modal'
import { formatDate } from '@/lib/utils/dateFormat'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'
import { adminApiFetch, adminSession } from '@/app/api/admin/_shared/client'

interface Skill {
  id: string
  title: string
  description: string
  type: 'skill-angebot' | 'skill-gesuch'
  offer?: string | null
  seek?: string | null
  community: CommunityId
  contact_name: string
  contact_info: string
  created_at: string
}

export default function AdminSkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<string>('alle')
  const [communityFilter, setCommunityFilter] = useState<string>('alle')
  const [community, setCommunity] = useState<CommunityId>('sheridan-junia')
  const [isSuperadmin, setIsSuperadmin] = useState(false)
  const [accessResolved, setAccessResolved] = useState(false)
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'skill-angebot' as Skill['type'],
    offer: '',
    seek: '',
    contact_name: '',
    contact_info: '',
  })

  useEffect(() => {
    let active = true

    adminSession().then((result) => {
      if (!active) {
        return
      }

      if (result.ok) {
        setIsSuperadmin(result.data.isSuperadmin)

        if (result.data.isSuperadmin) {
          setCommunityFilter('alle')
        } else if (result.data.community) {
          setCommunity(result.data.community)
          setCommunityFilter(result.data.community)
        }
      }

      setAccessResolved(true)
    })

    return () => {
      active = false
    }
  }, [])

  const fetchSkills = useCallback(async () => {
    if (!accessResolved) {
      return
    }

    setLoading(true)

    const params = new URLSearchParams()

    if (typeFilter !== 'alle') {
      params.set('type', typeFilter)
    }

    if (!isSuperadmin) {
      params.set('community', community)
    } else if (communityFilter !== 'alle') {
      params.set('community', communityFilter)
    }

    const query = params.toString()
    const result = await adminApiFetch<Skill[]>(
      `/api/admin/content/skills${query ? `?${query}` : ''}`
    )

    if (result.ok) {
      setSkills(result.data)
    } else {
      console.error('Error fetching skills:', result.error)
    }

    setLoading(false)
  }, [typeFilter, communityFilter, community, isSuperadmin, accessResolved])

  useEffect(() => {
    fetchSkills()
  }, [fetchSkills])

  const openEditModal = (skill: Skill) => {
    setEditingSkill(skill)
    setCommunity(skill.community)
    setFormData({
      title: skill.title,
      description: skill.description,
      type: skill.type,
      offer: skill.offer || '',
      seek: skill.seek || '',
      contact_name: skill.contact_name,
      contact_info: skill.contact_info,
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSkill) return

    const result = await adminApiFetch(`/api/admin/content/skills/${editingSkill.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: formData.title,
        description: formData.description,
        type: formData.type,
        offer: formData.type === 'skill-angebot' ? formData.offer || null : null,
        seek: formData.type === 'skill-gesuch' ? formData.seek || null : null,
        community,
        contact_name: formData.contact_name,
        contact_info: formData.contact_info,
      }),
    })

    if (!result.ok) {
      alert(`Fehler beim Aktualisieren: ${result.error}`)
      return
    }

    setIsModalOpen(false)
    setEditingSkill(null)
    fetchSkills()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Eintrag wirklich löschen?')) return

    const result = await adminApiFetch(`/api/admin/content/skills/${id}`, {
      method: 'DELETE',
    })

    if (!result.ok) {
      alert(`Fehler beim Löschen: ${result.error}`)
      return
    }

    fetchSkills()
  }

  const typeLabels: Record<string, string> = {
    'skill-angebot': 'Angebot',
    'skill-gesuch': 'Gesuch',
  }

  const typeStyles: Record<string, string> = {
    'skill-angebot': 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
    'skill-gesuch': 'bg-[var(--color-info-soft)] text-[var(--color-info)]',
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <p className="app-kicker">Moderation</p>
        <h1 className="mb-1.5 text-[1.5rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.8rem]">
          Nachbarschaftshilfe verwalten
        </h1>
        <p className="mb-0 max-w-[52rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
          Einträge der Nachbarschaftshilfe Ihrer Community bearbeiten und löschen.
        </p>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4" aria-label="Nachbarschaftshilfe filtern">
        <div className={`grid grid-cols-1 gap-3 ${isSuperadmin ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          <div>
            <label htmlFor="admin-skill-type-filter" className="mb-1.5 block text-[0.75rem] font-semibold">
              Art
            </label>
            <select id="admin-skill-type-filter" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input">
              <option value="alle">Alle</option>
              <option value="skill-angebot">Angebote</option>
              <option value="skill-gesuch">Gesuche</option>
            </select>
          </div>
          {isSuperadmin && (
            <div>
              <label htmlFor="admin-skill-community-filter" className="mb-1.5 block text-[0.75rem] font-semibold">
                Gemeinschaft
              </label>
              <select id="admin-skill-community-filter" value={communityFilter} onChange={(e) => setCommunityFilter(e.target.value)} className="input">
                <option value="alle">Alle</option>
                {Object.entries(COMMUNITIES).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-end text-[0.75rem] text-[var(--color-text-muted)]">
            {loading ? 'Einträge werden geladen …' : `${skills.length} ${skills.length === 1 ? 'Eintrag' : 'Einträge'}`}
          </div>
        </div>
      </section>

      {!accessResolved || loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-[0.84rem] text-[var(--color-text-muted)]">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          Einträge werden geladen …
        </div>
      ) : skills.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <Lightbulb aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.15rem] leading-tight">Keine Einträge gefunden</h2>
          <p className="mb-0 text-[0.82rem] text-[var(--color-text-muted)]">
            Für diese Auswahl gibt es aktuell keine Einträge der Nachbarschaftshilfe.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {skills.map((skill) => {
            const Icon = skill.type === 'skill-angebot' ? Lightbulb : Search

            return (
              <li key={skill.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${typeStyles[skill.type]}`}>
                        <Icon aria-hidden="true" className="h-3 w-3" />
                        {typeLabels[skill.type]}
                      </span>
                      <span className="text-[0.68rem] text-[var(--color-text-muted)]">{COMMUNITIES[skill.community].name}</span>
                      <span className="text-[0.68rem] text-[var(--color-text-muted)]">{formatDate(skill.created_at)}</span>
                    </div>
                    <h2 className="mb-1 text-[0.98rem] font-semibold leading-snug">{skill.title}</h2>
                    <p className="mb-1 line-clamp-2 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">{skill.description}</p>
                    {(skill.offer || skill.seek) && (
                      <div className="mb-1.5 rounded-lg bg-[var(--color-bg)] p-2.5 text-[0.76rem]">
                        {skill.offer && <p className="mb-0"><strong>Bietet:</strong> {skill.offer}</p>}
                        {skill.seek && <p className="mb-0"><strong>Sucht:</strong> {skill.seek}</p>}
                      </div>
                    )}
                    <p className="mb-0 text-[0.74rem] text-[var(--color-text-muted)]">
                      <strong className="font-semibold text-[var(--color-text)]">Kontakt:</strong> {skill.contact_name} ({skill.contact_info})
                    </p>
                  </div>

                  <div className="grid shrink-0 grid-cols-2 gap-1.5">
                    <button onClick={() => openEditModal(skill)} className="btn-secondary text-[0.74rem]">
                      <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      Bearbeiten
                    </button>
                    <button onClick={() => handleDelete(skill.id)} className="btn-danger text-[0.74rem]">
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Löschen
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Eintrag bearbeiten" size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="admin-skill-title" className="mb-1.5 block text-[0.78rem] font-semibold">Titel *</label>
            <input id="admin-skill-title" type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="input" required />
          </div>
          <div>
            <label htmlFor="admin-skill-description" className="mb-1.5 block text-[0.78rem] font-semibold">Beschreibung *</label>
            <textarea id="admin-skill-description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input min-h-[120px]" required />
          </div>
          <div>
            <label htmlFor="admin-skill-type" className="mb-1.5 block text-[0.78rem] font-semibold">Art *</label>
            <select id="admin-skill-type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value as Skill['type'] })} className="input">
              <option value="skill-angebot">Angebot</option>
              <option value="skill-gesuch">Gesuch</option>
            </select>
          </div>
          {formData.type === 'skill-angebot' && (
            <div>
              <label htmlFor="admin-skill-offer" className="mb-1.5 block text-[0.78rem] font-semibold">Ich biete</label>
              <input id="admin-skill-offer" type="text" value={formData.offer} onChange={(e) => setFormData({ ...formData, offer: e.target.value })} className="input" />
            </div>
          )}
          {formData.type === 'skill-gesuch' && (
            <div>
              <label htmlFor="admin-skill-seek" className="mb-1.5 block text-[0.78rem] font-semibold">Ich suche</label>
              <input id="admin-skill-seek" type="text" value={formData.seek} onChange={(e) => setFormData({ ...formData, seek: e.target.value })} className="input" />
            </div>
          )}
          {isSuperadmin && (
            <div>
              <label htmlFor="admin-skill-community" className="mb-1.5 block text-[0.78rem] font-semibold">Gemeinschaft *</label>
              <select id="admin-skill-community" value={community} onChange={(e) => setCommunity(e.target.value as CommunityId)} className="input">
                {Object.entries(COMMUNITIES).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label htmlFor="admin-skill-contact-name" className="mb-1.5 block text-[0.78rem] font-semibold">Name *</label>
              <input id="admin-skill-contact-name" type="text" value={formData.contact_name} onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })} className="input" required />
            </div>
            <div>
              <label htmlFor="admin-skill-contact-info" className="mb-1.5 block text-[0.78rem] font-semibold">Kontakt *</label>
              <input id="admin-skill-contact-info" type="text" value={formData.contact_info} onChange={(e) => setFormData({ ...formData, contact_info: e.target.value })} className="input" required />
            </div>
          </div>
          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-4 sm:flex-row">
            <button type="submit" className="btn-primary flex-1">Speichern</button>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Abbrechen</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
