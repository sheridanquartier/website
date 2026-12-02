'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  ArrowLeftRight,
  ClipboardList,
  Loader2,
  Pencil,
  Search,
  Tag,
  Trash2,
} from 'lucide-react'
import Modal from '@/components/Modal'
import { formatDate } from '@/lib/utils/dateFormat'
import { COMMUNITIES, CATEGORIES, type CommunityId } from '@/lib/constants'
import { adminApiFetch, adminSession } from '@/app/api/admin/_shared/client'

interface Post {
  id: string
  title: string
  description: string
  type: 'angebot' | 'gesuch' | 'tausch'
  category: string
  offer?: string | null
  seek?: string | null
  community: CommunityId
  contact_name: string
  contact_info: string
  expires_at: string
  created_at: string
}

interface PostFormData {
  title: string
  description: string
  type: Post['type']
  category: string
  offer: string
  seek: string
  contact_name: string
  contact_info: string
}

export default function AdminSchwarzesBrettPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<string>('alle')
  const [communityFilter, setCommunityFilter] = useState<string>('alle')
  const [community, setCommunity] = useState<CommunityId>('sheridan-junia')
  const [isSuperadmin, setIsSuperadmin] = useState(false)
  const [accessResolved, setAccessResolved] = useState(false)
  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState<PostFormData>({
    title: '',
    description: '',
    type: 'angebot' as Post['type'],
    category: CATEGORIES[0],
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

  const fetchPosts = useCallback(async () => {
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
    const result = await adminApiFetch<Post[]>(
      `/api/admin/content/posts${query ? `?${query}` : ''}`
    )

    if (result.ok) {
      setPosts(result.data)
    } else {
      console.error('Error fetching posts:', result.error)
    }

    setLoading(false)
  }, [typeFilter, communityFilter, community, isSuperadmin, accessResolved])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  const openEditModal = (post: Post) => {
    setEditingPost(post)
    setCommunity(post.community)
    setFormData({
      title: post.title,
      description: post.description,
      type: post.type,
      category: post.category,
      offer: post.offer || '',
      seek: post.seek || '',
      contact_name: post.contact_name,
      contact_info: post.contact_info,
    })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPost) return

    const result = await adminApiFetch(`/api/admin/content/posts/${editingPost.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: formData.title,
        description: formData.description,
        type: formData.type,
        category: formData.category,
        offer: formData.type === 'tausch' ? formData.offer || null : null,
        seek: formData.type === 'tausch' ? formData.seek || null : null,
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
    setEditingPost(null)
    fetchPosts()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Eintrag wirklich löschen?')) return

    const result = await adminApiFetch(`/api/admin/content/posts/${id}`, {
      method: 'DELETE',
    })

    if (!result.ok) {
      alert(`Fehler beim Löschen: ${result.error}`)
      return
    }

    fetchPosts()
  }

  const typeLabels: Record<string, string> = {
    angebot: 'Angebot',
    gesuch: 'Gesuch',
    tausch: 'Tauschangebot',
  }

  const typeStyles: Record<string, string> = {
    angebot: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
    gesuch: 'bg-[var(--color-info-soft)] text-[var(--color-info)]',
    tausch: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  }

  const typeIcons = {
    angebot: Tag,
    gesuch: Search,
    tausch: ArrowLeftRight,
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <p className="app-kicker">Moderation</p>
        <h1 className="mb-1.5 text-[1.5rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.8rem]">
          Schwarzes Brett verwalten
        </h1>
        <p className="mb-0 max-w-[52rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
          Angebote, Gesuche und Tauschangebote Ihrer Community bearbeiten und löschen.
        </p>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4" aria-label="Einträge filtern">
        <div className={`grid grid-cols-1 gap-3 ${isSuperadmin ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          <div>
            <label htmlFor="admin-post-type-filter" className="mb-1.5 block text-[0.75rem] font-semibold">
              Art
            </label>
            <select id="admin-post-type-filter" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input">
              <option value="alle">Alle</option>
              <option value="angebot">Angebote</option>
              <option value="gesuch">Gesuche</option>
              <option value="tausch">Tauschangebote</option>
            </select>
          </div>
          {isSuperadmin && (
            <div>
              <label htmlFor="admin-post-community-filter" className="mb-1.5 block text-[0.75rem] font-semibold">
                Gemeinschaft
              </label>
              <select id="admin-post-community-filter" value={communityFilter} onChange={(e) => setCommunityFilter(e.target.value)} className="input">
                <option value="alle">Alle</option>
                {Object.entries(COMMUNITIES).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-end text-[0.75rem] text-[var(--color-text-muted)]">
            {loading ? 'Einträge werden geladen …' : `${posts.length} ${posts.length === 1 ? 'Eintrag' : 'Einträge'}`}
          </div>
        </div>
      </section>

      {!accessResolved || loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-[0.84rem] text-[var(--color-text-muted)]">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          Einträge werden geladen …
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <ClipboardList aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.15rem] leading-tight">Keine Einträge gefunden</h2>
          <p className="mb-0 text-[0.82rem] text-[var(--color-text-muted)]">
            Für diese Auswahl gibt es aktuell keine Einträge.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {posts.map((post) => {
            const TypeIcon = typeIcons[post.type]

            return (
              <li key={post.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${typeStyles[post.type]}`}>
                        <TypeIcon aria-hidden="true" className="h-3 w-3" />
                        {typeLabels[post.type]}
                      </span>
                      <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[0.62rem] font-semibold text-[var(--color-text-muted)]">
                        {post.category}
                      </span>
                      <span className="text-[0.68rem] text-[var(--color-text-muted)]">{COMMUNITIES[post.community].name}</span>
                      <span className="text-[0.68rem] text-[var(--color-text-muted)]">{formatDate(post.created_at)}</span>
                    </div>
                    <h2 className="mb-1 text-[0.98rem] font-semibold leading-snug">{post.title}</h2>
                    <p className="mb-1 line-clamp-2 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">{post.description}</p>
                    {post.type === 'tausch' && (post.offer || post.seek) && (
                      <div className="mb-1.5 rounded-lg bg-[var(--color-bg)] p-2.5 text-[0.76rem]">
                        {post.offer && <p className="mb-0"><strong>Bietet:</strong> {post.offer}</p>}
                        {post.seek && <p className="mb-0"><strong>Sucht:</strong> {post.seek}</p>}
                      </div>
                    )}
                    <p className="mb-0 text-[0.74rem] text-[var(--color-text-muted)]">
                      <strong className="font-semibold text-[var(--color-text)]">Kontakt:</strong> {post.contact_name} ({post.contact_info})
                    </p>
                  </div>

                  <div className="grid shrink-0 grid-cols-2 gap-1.5">
                    <button onClick={() => openEditModal(post)} className="btn-secondary text-[0.74rem]">
                      <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      Bearbeiten
                    </button>
                    <button onClick={() => handleDelete(post.id)} className="btn-danger text-[0.74rem]">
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Eintrag bearbeiten"
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="admin-post-title" className="mb-1.5 block text-[0.78rem] font-semibold">Titel *</label>
            <input id="admin-post-title" type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="input" required />
          </div>
          <div>
            <label htmlFor="admin-post-description" className="mb-1.5 block text-[0.78rem] font-semibold">Beschreibung *</label>
            <textarea id="admin-post-description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input min-h-[120px]" required />
          </div>
          <div>
            <label htmlFor="admin-post-type" className="mb-1.5 block text-[0.78rem] font-semibold">Art *</label>
            <select id="admin-post-type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value as Post['type'] })} className="input">
              <option value="angebot">Angebot</option>
              <option value="gesuch">Gesuch</option>
              <option value="tausch">Tauschangebot</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-post-category" className="mb-1.5 block text-[0.78rem] font-semibold">Kategorie *</label>
            <select id="admin-post-category" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="input">
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          {formData.type === 'tausch' && (
            <fieldset className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <legend className="mb-1 text-[0.78rem] font-semibold">Tauschdetails</legend>
              <div>
                <label htmlFor="admin-post-offer" className="mb-1.5 block text-[0.72rem] font-medium text-[var(--color-text-muted)]">Ich biete</label>
                <input id="admin-post-offer" type="text" value={formData.offer} onChange={(e) => setFormData({ ...formData, offer: e.target.value })} className="input" />
              </div>
              <div>
                <label htmlFor="admin-post-seek" className="mb-1.5 block text-[0.72rem] font-medium text-[var(--color-text-muted)]">Ich suche</label>
                <input id="admin-post-seek" type="text" value={formData.seek} onChange={(e) => setFormData({ ...formData, seek: e.target.value })} className="input" />
              </div>
            </fieldset>
          )}
          {isSuperadmin && (
            <div>
              <label htmlFor="admin-post-community" className="mb-1.5 block text-[0.78rem] font-semibold">Gemeinschaft *</label>
              <select id="admin-post-community" value={community} onChange={(e) => setCommunity(e.target.value as CommunityId)} className="input">
                {Object.entries(COMMUNITIES).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label htmlFor="admin-post-contact-name" className="mb-1.5 block text-[0.78rem] font-semibold">Name *</label>
              <input id="admin-post-contact-name" type="text" value={formData.contact_name} onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })} className="input" required />
            </div>
            <div>
              <label htmlFor="admin-post-contact-info" className="mb-1.5 block text-[0.78rem] font-semibold">Kontakt *</label>
              <input id="admin-post-contact-info" type="text" value={formData.contact_info} onChange={(e) => setFormData({ ...formData, contact_info: e.target.value })} className="input" required />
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
