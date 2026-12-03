'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  CheckCircle2,
  CircleSlash,
  Loader2,
  Package,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import Modal from '@/components/Modal'
import ImageUpload from '@/components/ImageUpload'
import { uploadImage, deleteImage } from '@/lib/utils/imageUpload'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'
import { adminApiFetch, adminSession } from '@/app/api/admin/_shared/client'

interface LendItem {
  id: string
  name: string
  description: string | null
  category: string
  image_url: string | null
  community: CommunityId
  available: boolean
  contact: string | null
}

const CATEGORIES = ['werkzeug', 'garten', 'haushalt', 'freizeit', 'sonstiges']
const CATEGORY_LABELS: Record<string, string> = {
  werkzeug: 'Werkzeug',
  garten: 'Garten',
  haushalt: 'Haushalt',
  freizeit: 'Freizeit',
  sonstiges: 'Sonstiges'
}

export default function AdminVerleihpoolPage() {
  const [items, setItems] = useState<LendItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<LendItem | null>(null)
  const [community, setCommunity] = useState<CommunityId>('sheridan-junia')
  const [communityFilter, setCommunityFilter] = useState<string>('alle')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [isSuperadmin, setIsSuperadmin] = useState(false)
  const [accessResolved, setAccessResolved] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'werkzeug',
    contact: '',
    available: true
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

  const fetchItems = useCallback(async () => {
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
    const result = await adminApiFetch<LendItem[]>(
      `/api/admin/content/lend${query ? `?${query}` : ''}`
    )

    if (result.ok) {
      setItems(result.data)
    } else {
      console.error('Error fetching items:', result.error)
    }

    setLoading(false)
  }, [communityFilter, community, isSuperadmin, accessResolved])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const openCreateModal = () => {
    setEditingItem(null)
    setImageFile(null)
    setFormData({
      name: '',
      description: '',
      category: 'werkzeug',
      contact: '',
      available: true
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item: LendItem) => {
    setEditingItem(item)
    setCommunity(item.community)
    setImageFile(null)
    setFormData({
      name: item.name,
      description: item.description || '',
      category: item.category,
      contact: item.contact || '',
      available: item.available
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      let imageUrl: string | null = editingItem?.image_url || null

      // Wenn neues Bild hochgeladen wurde
      if (imageFile) {
        // Altes Bild löschen falls vorhanden
        if (editingItem?.image_url) {
          try {
            await deleteImage(editingItem.image_url)
          } catch (error) {
            console.error('Error deleting old image:', error)
          }
        }
        // Neues Bild hochladen
        imageUrl = await uploadImage(imageFile)
      }

      const itemData = {
        name: formData.name,
        description: formData.description || null,
        category: formData.category,
        contact: formData.contact || null,
        image_url: imageUrl,
        available: formData.available,
        community
      }

      const result = editingItem
        ? await adminApiFetch(`/api/admin/content/lend/${editingItem.id}`, {
            method: 'PATCH',
            body: JSON.stringify(itemData),
          })
        : await adminApiFetch('/api/admin/content/lend', {
            method: 'POST',
            body: JSON.stringify(itemData),
          })

      if (!result.ok) {
        console.error('Error saving item:', result.error)
        alert(
          editingItem
            ? `Fehler beim Aktualisieren: ${result.error}`
            : `Fehler beim Erstellen: ${result.error}`
        )
        return
      }

      setIsModalOpen(false)
      setImageFile(null)
      fetchItems()
    } catch (error) {
      console.error('Unexpected error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler'
      alert(`Ein unerwarteter Fehler ist aufgetreten: ${errorMessage}`)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Artikel wirklich löschen?')) return

    const result = await adminApiFetch(`/api/admin/content/lend/${id}`, {
      method: 'DELETE',
    })

    if (!result.ok) {
      console.error('Error deleting item:', result.error)
      alert('Fehler beim Löschen')
      return
    }

    fetchItems()
  }

  const toggleAvailable = async (item: LendItem) => {
    const result = await adminApiFetch(`/api/admin/content/lend/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ available: !item.available }),
    })

    if (!result.ok) {
      console.error('Error toggling availability:', result.error)
      alert('Fehler beim Aktualisieren')
      return
    }

    fetchItems()
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Teilen</p>
            <h1 className="mb-1.5 text-[1.5rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.8rem]">
              Verleihpool verwalten
            </h1>
            <p className="mb-0 max-w-[48rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
              Artikel hinzufügen, bearbeiten und den Verfügbarkeitsstatus pflegen.
            </p>
          </div>
          <button onClick={openCreateModal} className="btn-primary w-full shrink-0 sm:w-auto">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Neuer Artikel
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4" aria-label="Artikel filtern">
        <div className={`grid grid-cols-1 gap-3 ${isSuperadmin ? 'md:grid-cols-2' : ''}`}>
          {isSuperadmin && (
            <div>
              <label htmlFor="admin-lend-community-filter" className="mb-1.5 block text-[0.75rem] font-semibold">
                Gemeinschaft
              </label>
              <select
                id="admin-lend-community-filter"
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
            {loading ? 'Artikel werden geladen …' : `${items.length} Artikel`}
          </div>
        </div>
      </section>

      {!accessResolved || loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-[0.84rem] text-[var(--color-text-muted)]">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          Artikel werden geladen …
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <Package aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.15rem] leading-tight">Noch keine Artikel erstellt</h2>
          <p className="mb-4 text-[0.82rem] text-[var(--color-text-muted)]">
            Der erste Artikel erscheint dann im Verleihpool im Bereich Mein Quartier.
          </p>
          <button onClick={openCreateModal} className="btn-primary text-[0.8rem]">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Artikel erstellen
          </button>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <h2 className="mb-0 text-[0.98rem] font-semibold leading-snug">{item.name}</h2>
                    <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[0.62rem] font-semibold text-[var(--color-text-muted)]">
                      {COMMUNITIES[item.community].name}
                    </span>
                    <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[0.62rem] font-semibold text-[var(--color-text-muted)]">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${
                        item.available
                          ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                          : 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]'
                      }`}
                    >
                      {item.available ? (
                        <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                      ) : (
                        <CircleSlash aria-hidden="true" className="h-3 w-3" />
                      )}
                      {item.available ? 'Verfügbar' : 'Vergeben'}
                    </span>
                  </div>
                  {item.description && (
                    <p className="mb-1 line-clamp-2 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">{item.description}</p>
                  )}
                  {item.contact && (
                    <p className="mb-0 text-[0.74rem] text-[var(--color-text-muted)]">
                      <strong className="font-semibold text-[var(--color-text)]">Kontakt:</strong> {item.contact}
                    </p>
                  )}
                </div>
                <div className="grid shrink-0 grid-cols-3 gap-1.5 lg:grid-cols-1">
                  <button onClick={() => toggleAvailable(item)} className="btn-secondary text-[0.72rem]">
                    {item.available ? (
                      <>
                        <CircleSlash aria-hidden="true" className="h-3.5 w-3.5" />
                        Als vergeben
                      </>
                    ) : (
                      <>
                        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Als verfügbar
                      </>
                    )}
                  </button>
                  <button onClick={() => openEditModal(item)} className="btn-secondary text-[0.72rem]">
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    Bearbeiten
                  </button>
                  <button onClick={() => handleDelete(item.id)} className="btn-danger text-[0.72rem]">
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
        title={editingItem ? 'Artikel bearbeiten' : 'Neuer Artikel'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-lend-name" className="mb-1.5 block text-[0.78rem] font-semibold">Name *</label>
            <input
              id="admin-lend-name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-lend-description" className="mb-1.5 block text-[0.78rem] font-semibold">Beschreibung</label>
            <textarea
              id="admin-lend-description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input min-h-[100px]"
            />
          </div>

          <div>
            <label htmlFor="admin-lend-category" className="mb-1.5 block text-[0.78rem] font-semibold">Kategorie *</label>
            <select
              id="admin-lend-category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="input"
              required
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-lend-contact" className="mb-1.5 block text-[0.78rem] font-semibold">Kontaktinfo</label>
            <input
              id="admin-lend-contact"
              type="text"
              value={formData.contact}
              onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
              className="input"
              placeholder="E-Mail oder Name"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[0.78rem] font-semibold">Bild (optional, max. 1 MB)</span>
            <ImageUpload
              onImageSelect={setImageFile}
              currentImage={editingItem?.image_url || null}
            />
          </div>

          {isSuperadmin && (
            <div>
              <label htmlFor="admin-lend-community" className="mb-1.5 block text-[0.78rem] font-semibold">Gemeinschaft *</label>
              <select
                id="admin-lend-community"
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

          <div>
            <label htmlFor="admin-lend-available" className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5">
              <input
                id="admin-lend-available"
                type="checkbox"
                checked={formData.available}
                onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
                className="h-5 w-5 rounded border-[var(--color-border-strong)]"
              />
              <span className="text-[0.82rem] font-medium">Verfügbar</span>
            </label>
          </div>

          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-4 sm:flex-row">
            <button type="submit" className="btn-primary flex-1">
              {editingItem ? 'Aktualisieren' : 'Erstellen'}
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
