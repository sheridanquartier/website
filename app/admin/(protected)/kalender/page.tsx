'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  CalendarDays,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import Modal from '@/components/Modal'
import { formatDate, formatTime } from '@/lib/utils/dateFormat'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'
import { adminApiFetch, adminSession } from '@/app/api/admin/_shared/client'

interface Event {
  id: string
  title: string
  description: string | null
  location: string | null
  starts_at: string
  ends_at: string | null
  community: CommunityId
}

export default function AdminKalenderPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [community, setCommunity] = useState<CommunityId>('sheridan-junia')
  const [communityFilter, setCommunityFilter] = useState<string>('alle')
  const [isSuperadmin, setIsSuperadmin] = useState(false)
  const [accessResolved, setAccessResolved] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    starts_at_date: '',
    starts_at_time: '',
    ends_at_date: '',
    ends_at_time: ''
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

  const fetchEvents = useCallback(async () => {
    if (!accessResolved) {
      return
    }

    setLoading(true)

    const params = new URLSearchParams()

    if (!isSuperadmin) {
      params.set('community', community)
    } else if (communityFilter !== 'alle') {
      params.set('community', communityFilter)
    }

    const query = params.toString()
    const result = await adminApiFetch<Event[]>(
      `/api/admin/content/events${query ? `?${query}` : ''}`
    )

    if (result.ok) {
      setEvents(result.data)
    } else {
      console.error('Error fetching events:', result.error)
    }

    setLoading(false)
  }, [communityFilter, community, isSuperadmin, accessResolved])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const openCreateModal = () => {
    setEditingEvent(null)
    setFormData({
      title: '',
      description: '',
      location: '',
      starts_at_date: '',
      starts_at_time: '',
      ends_at_date: '',
      ends_at_time: ''
    })
    setIsModalOpen(true)
  }

  const openEditModal = (event: Event) => {
    setEditingEvent(event)
    setCommunity(event.community)
    const startsAt = new Date(event.starts_at)
    const endsAt = event.ends_at ? new Date(event.ends_at) : null

    setFormData({
      title: event.title,
      description: event.description || '',
      location: event.location || '',
      starts_at_date: startsAt.toISOString().split('T')[0],
      starts_at_time: startsAt.toTimeString().substring(0, 5),
      ends_at_date: endsAt ? endsAt.toISOString().split('T')[0] : '',
      ends_at_time: endsAt ? endsAt.toTimeString().substring(0, 5) : ''
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const startsAt = new Date(`${formData.starts_at_date}T${formData.starts_at_time}`)
    const endsAt = formData.ends_at_date && formData.ends_at_time
      ? new Date(`${formData.ends_at_date}T${formData.ends_at_time}`)
      : null

    const eventData = {
      title: formData.title,
      description: formData.description || null,
      location: formData.location || null,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt ? endsAt.toISOString() : null,
      community
    }

    const result = editingEvent
      ? await adminApiFetch(`/api/admin/content/events/${editingEvent.id}`, {
          method: 'PATCH',
          body: JSON.stringify(eventData),
        })
      : await adminApiFetch('/api/admin/content/events', {
          method: 'POST',
          body: JSON.stringify(eventData),
        })

    if (!result.ok) {
      console.error('Error saving event:', result.error)
      alert(editingEvent ? 'Fehler beim Aktualisieren' : 'Fehler beim Erstellen')
      return
    }

    setIsModalOpen(false)
    fetchEvents()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Event wirklich löschen?')) return

    const result = await adminApiFetch(`/api/admin/content/events/${id}`, {
      method: 'DELETE',
    })

    if (!result.ok) {
      console.error('Error deleting event:', result.error)
      alert('Fehler beim Löschen')
      return
    }

    fetchEvents()
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Termine</p>
            <h1 className="mb-1.5 text-[1.5rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.8rem]">
              Kalender verwalten
            </h1>
            <p className="mb-0 max-w-[48rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
              Events für die Gemeinschaft erstellen, bearbeiten und löschen.
            </p>
          </div>
          <button onClick={openCreateModal} className="btn-primary w-full shrink-0 sm:w-auto">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Neues Event
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4" aria-label="Events filtern">
        <div className={`grid grid-cols-1 gap-3 ${isSuperadmin ? 'md:grid-cols-2' : ''}`}>
          {isSuperadmin && (
            <div>
              <label htmlFor="calendar-community-filter" className="mb-1.5 block text-[0.75rem] font-semibold">
                Gemeinschaft
              </label>
              <select
                id="calendar-community-filter"
                value={communityFilter}
                onChange={(e) => setCommunityFilter(e.target.value)}
                className="input"
              >
                <option value="alle">Alle</option>
                <option value="sheridan-junia">Sheridan Park & Junia</option>
                <option value="wagnisshare">wagnisSHARE</option>
                <option value="wogenau">WOGENAU</option>
              </select>
            </div>
          )}
          <div className="flex items-end text-[0.75rem] text-[var(--color-text-muted)]">
            {loading ? 'Events werden geladen …' : `${events.length} ${events.length === 1 ? 'Event' : 'Events'}`}
          </div>
        </div>
      </section>

      {!accessResolved || loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-[0.84rem] text-[var(--color-text-muted)]">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          Events werden geladen …
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <CalendarDays aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.15rem] leading-tight">Noch keine Events erstellt</h2>
          <p className="mb-4 text-[0.82rem] text-[var(--color-text-muted)]">
            Erstellen Sie den ersten Termin für die Gemeinschaft.
          </p>
          <button onClick={openCreateModal} className="btn-primary text-[0.8rem]">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Event erstellen
          </button>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {events.map((event) => (
            <li key={event.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 flex-1 gap-3">
                  <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
                    <span className="text-[1rem] font-bold leading-none">{formatDate(event.starts_at, 'dd')}</span>
                    <span className="mt-0.5 text-[0.58rem] font-semibold uppercase">{formatDate(event.starts_at, 'MMM')}</span>
                  </span>
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[0.62rem] font-semibold text-[var(--color-text-muted)]">
                        {COMMUNITIES[event.community].name}
                      </span>
                      <span className="text-[0.68rem] text-[var(--color-text-muted)]">{formatDate(event.starts_at)}</span>
                    </div>
                    <h2 className="mb-1 text-[0.98rem] font-semibold leading-snug">{event.title}</h2>
                    {event.description && (
                      <p className="mb-1 line-clamp-2 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">
                        {event.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.72rem] text-[var(--color-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock aria-hidden="true" className="h-3 w-3" />
                        {formatTime(event.starts_at)} Uhr
                        {event.ends_at && ` – ${formatTime(event.ends_at)} Uhr`}
                      </span>
                      {event.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin aria-hidden="true" className="h-3 w-3" />
                          {event.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-2 gap-1.5">
                  <button onClick={() => openEditModal(event)} className="btn-secondary text-[0.74rem]">
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    Bearbeiten
                  </button>
                  <button onClick={() => handleDelete(event.id)} className="btn-danger text-[0.74rem]">
                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    Löschen
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEvent ? 'Event bearbeiten' : 'Neues Event'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="event-title" className="mb-1.5 block text-[0.78rem] font-semibold">Titel *</label>
            <input
              id="event-title"
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label htmlFor="event-description" className="mb-1.5 block text-[0.78rem] font-semibold">Beschreibung</label>
            <textarea
              id="event-description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input min-h-[100px]"
            />
          </div>

          <div>
            <label htmlFor="event-location" className="mb-1.5 block text-[0.78rem] font-semibold">Ort</label>
            <input
              id="event-location"
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="input"
            />
          </div>

          {isSuperadmin && (
            <div>
              <label htmlFor="event-community" className="mb-1.5 block text-[0.78rem] font-semibold">Gemeinschaft *</label>
              <select
                id="event-community"
                value={community}
                onChange={(e) => setCommunity(e.target.value as CommunityId)}
                className="input"
                required
              >
                {Object.entries(COMMUNITIES).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="event-start-date" className="mb-1.5 block text-[0.78rem] font-semibold">Startdatum *</label>
              <input
                id="event-start-date"
                type="date"
                value={formData.starts_at_date}
                onChange={(e) => setFormData({ ...formData, starts_at_date: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label htmlFor="event-start-time" className="mb-1.5 block text-[0.78rem] font-semibold">Startzeit *</label>
              <input
                id="event-start-time"
                type="time"
                value={formData.starts_at_time}
                onChange={(e) => setFormData({ ...formData, starts_at_time: e.target.value })}
                className="input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="event-end-date" className="mb-1.5 block text-[0.78rem] font-semibold">Enddatum</label>
              <input
                id="event-end-date"
                type="date"
                value={formData.ends_at_date}
                onChange={(e) => setFormData({ ...formData, ends_at_date: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="event-end-time" className="mb-1.5 block text-[0.78rem] font-semibold">Endzeit</label>
              <input
                id="event-end-time"
                type="time"
                value={formData.ends_at_time}
                onChange={(e) => setFormData({ ...formData, ends_at_time: e.target.value })}
                className="input"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-4 sm:flex-row">
            <button type="submit" className="btn-primary flex-1">
              {editingEvent ? 'Aktualisieren' : 'Erstellen'}
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn-secondary"
            >
              Abbrechen
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
