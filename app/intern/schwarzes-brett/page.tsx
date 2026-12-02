'use client'

import { useEffect, useState, useCallback } from 'react'
import { ClipboardList, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import PostCard from '@/components/PostCard'
import Modal from '@/components/Modal'
import ImageUpload from '@/components/ImageUpload'
import FilterBar from '@/components/FilterBar'
import Toast from '@/components/Toast'
import { uploadInternalImage } from '@/lib/utils/imageUpload'
import { COMMUNITIES, CATEGORIES, type CommunityId } from '@/lib/constants'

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
  image_url?: string | null
}

interface PostFormData {
  title: string
  description: string
  type: Post['type']
  category: string
  offer: string
  seek: string
  community: CommunityId
  contact_name: string
  contact_info: string
  expires_days: string
}

const OWNED_POSTS_KEY = 'quartier_owned_posts'

export default function SchwarzesBrettPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [ownedPostIds, setOwnedPostIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const [typeFilter, setTypeFilter] = useState<string>('alle')
  const [communityFilter, setCommunityFilter] = useState<string>('alle')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')
  const [formData, setFormData] = useState<PostFormData>({
    title: '',
    description: '',
    type: 'angebot' as 'angebot' | 'gesuch' | 'tausch',
    category: CATEGORIES[0],
    offer: '',
    seek: '',
    community: 'sheridan-junia' as CommunityId,
    contact_name: '',
    contact_info: '',
    expires_days: '30',
  })

  useEffect(() => {
    const stored = window.localStorage.getItem(OWNED_POSTS_KEY)
    if (stored) {
      setOwnedPostIds(JSON.parse(stored))
    }
  }, [])

  const persistOwnedPost = (id: string) => {
    const nextIds = Array.from(new Set([...ownedPostIds, id]))
    setOwnedPostIds(nextIds)
    window.localStorage.setItem(OWNED_POSTS_KEY, JSON.stringify(nextIds))
  }

  const removeOwnedPost = (id: string) => {
    const nextIds = ownedPostIds.filter((postId) => postId !== id)
    setOwnedPostIds(nextIds)
    window.localStorage.setItem(OWNED_POSTS_KEY, JSON.stringify(nextIds))
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'angebot',
      category: CATEGORIES[0],
      offer: '',
      seek: '',
      community: 'sheridan-junia',
      contact_name: '',
      contact_info: '',
      expires_days: '30',
    })
    setImageFile(null)
    setEditingPost(null)
    setFormError('')
    setFormSuccess('')
  }

  const fetchPosts = useCallback(async () => {
    setLoading(true)

    try {
      const params = new URLSearchParams()

      if (typeFilter !== 'alle') {
        params.set('type', typeFilter)
      }

      if (communityFilter !== 'alle') {
        params.set('community', communityFilter)
      }

      const queryString = params.toString()
      const response = await fetch(
        `/api/intern/posts${queryString ? `?${queryString}` : ''}`,
        { cache: 'no-store' }
      )

      if (!response.ok) {
        console.error('Error fetching posts:', response.status)
      } else {
        const data = await response.json()
        setPosts(Array.isArray(data) ? (data as Post[]) : [])
      }
    } catch (error) {
      console.error('Error fetching posts:', error)
    } finally {
      setLoading(false)
    }
  }, [typeFilter, communityFilter])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  const openCreateModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const openEditModal = (post: Post) => {
    setEditingPost(post)
    setImageFile(null)
    const expiresDays = Math.max(
      1,
      Math.ceil((new Date(post.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    )

    setFormData({
      title: post.title,
      description: post.description,
      type: post.type,
      category: post.category,
      offer: post.offer || '',
      seek: post.seek || '',
      community: post.community,
      contact_name: post.contact_name,
      contact_info: post.contact_info,
      expires_days: String(expiresDays),
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setFormSuccess('')

    try {
      let imageUrl: string | null = editingPost?.image_url || null
      if (imageFile) {
        imageUrl = await uploadInternalImage(imageFile)
      }

      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + parseInt(formData.expires_days, 10))

      const payload = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        category: formData.category,
        offer: formData.type === 'tausch' ? formData.offer : null,
        seek: formData.type === 'tausch' ? formData.seek : null,
        community: formData.community,
        contact_name: formData.contact_name,
        contact_info: formData.contact_info,
        expires_at: expiresAt.toISOString(),
        image_url: imageUrl,
      }

      const response = await fetch(
        editingPost ? `/api/intern/posts/${editingPost.id}` : '/api/intern/posts',
        {
          method: editingPost ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      if (!response.ok) {
        const data = await response.json()
        setFormError(data.error || 'Fehler beim Speichern des Eintrags')
        return
      }

      if (!editingPost) {
        const data = await response.json()
        persistOwnedPost(data.id)
      }

      resetForm()
      setFormSuccess(editingPost ? 'Eintrag wurde aktualisiert.' : 'Eintrag wurde erstellt.')
      setIsModalOpen(false)
      fetchPosts()
    } catch (error) {
      console.error('Error:', error)
      setFormError(error instanceof Error ? error.message : 'Fehler beim Speichern des Eintrags')
    }
  }

  const handleDelete = async (postId: string) => {
    if (!confirm('Eintrag wirklich löschen?')) return

    const response = await fetch(`/api/intern/posts/${postId}`, { method: 'DELETE' })
    if (!response.ok) {
      const data = await response.json()
      alert(data.error || 'Fehler beim Löschen')
      return
    }

    removeOwnedPost(postId)
    fetchPosts()
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Teilen & Finden</p>
            <h1 className="mb-1.5 text-[1.55rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.85rem]">
              Schwarzes Brett
            </h1>
            <p className="mb-0 max-w-[42rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
              Angebote, Gesuche und Tauschangebote aus der Nachbarschaft durchsuchen oder selbst etwas einstellen.
            </p>
          </div>
          <button onClick={openCreateModal} className="btn-primary w-full shrink-0 sm:w-auto">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Neuer Eintrag
          </button>
        </div>
      </section>

      <FilterBar
        title="Einträge filtern"
        description={loading ? 'Einträge werden geladen …' : `${posts.length} aktive Einträge in dieser Auswahl`}
        actions={
          (typeFilter !== 'alle' || communityFilter !== 'alle') ? (
            <button
              type="button"
              onClick={() => { setTypeFilter('alle'); setCommunityFilter('alle') }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[0.75rem] font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Zurücksetzen
            </button>
          ) : null
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="post-type-filter" className="mb-1.5 block text-[0.75rem] font-semibold text-[var(--color-text)]">
              Art
            </label>
            <select
              id="post-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input"
            >
              <option value="alle">Alle</option>
              <option value="angebot">Angebote</option>
              <option value="gesuch">Gesuche</option>
              <option value="tausch">Tauschangebote</option>
            </select>
          </div>
          <div>
            <label htmlFor="post-community-filter" className="mb-1.5 block text-[0.75rem] font-semibold text-[var(--color-text)]">
              Gemeinschaft
            </label>
            <select
              id="post-community-filter"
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
        </div>
      </FilterBar>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Einträge werden geladen">
          {[0, 1, 2].map((index) => (
            <div key={index} className="animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="mb-3 flex gap-2">
                <div className="h-6 w-24 rounded-full bg-[var(--color-surface-muted)]" />
                <div className="h-6 w-16 rounded-full bg-[var(--color-surface-muted)]" />
              </div>
              <div className="mb-2 h-6 w-4/5 rounded bg-[var(--color-surface-muted)]" />
              <div className="mb-1.5 h-4 w-full rounded bg-[var(--color-surface-muted)]" />
              <div className="mb-1.5 h-4 w-5/6 rounded bg-[var(--color-surface-muted)]" />
              <div className="mt-4 h-4 w-1/2 rounded bg-[var(--color-surface-muted)]" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <ClipboardList aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.2rem] leading-tight">Noch keine passenden Einträge</h2>
          <p className="mx-auto mb-5 max-w-[34rem] text-[0.84rem] leading-relaxed text-[var(--color-text-muted)]">
            Für diese Auswahl ist gerade nichts aktiv. Setzen Sie die Filter zurück oder stellen Sie direkt selbst etwas ein.
          </p>
          <div className="flex flex-col justify-center gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => { setTypeFilter('alle'); setCommunityFilter('alle') }}
              className="btn-secondary"
            >
              Filter zurücksetzen
            </button>
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus aria-hidden="true" className="h-4 w-4" />
              Eintrag erstellen
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <div key={post.id} className="space-y-2.5">
              <PostCard
                title={post.title}
                description={post.description}
                type={post.type}
                category={post.category}
                offer={post.offer}
                seek={post.seek}
                community={post.community}
                contactName={post.contact_name}
                contactInfo={post.contact_info}
                expiresAt={post.expires_at}
                createdAt={post.created_at}
                imageUrl={post.image_url}
              />
              {ownedPostIds.includes(post.id) && (
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => openEditModal(post)} className="btn-secondary text-[0.78rem]">
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    Bearbeiten
                  </button>
                  <button onClick={() => handleDelete(post.id)} className="btn-danger text-[0.78rem]">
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
        onClose={() => {
          setIsModalOpen(false)
          resetForm()
        }}
        title={editingPost ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}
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
            <label htmlFor="post-title" className="mb-1.5 block text-[0.78rem] font-semibold">Titel *</label>
            <input id="post-title" type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="input" required />
            <p className="mb-0 mt-1.5 text-[0.72rem] text-[var(--color-text-muted)]">Beschreiben Sie kurz und konkret, worum es geht.</p>
          </div>

          <div>
            <label htmlFor="post-description" className="mb-1.5 block text-[0.78rem] font-semibold">Beschreibung *</label>
            <textarea id="post-description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input min-h-[120px]" required />
          </div>

          <div>
            <label htmlFor="post-type" className="mb-1.5 block text-[0.78rem] font-semibold">Art *</label>
            <select id="post-type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value as Post['type'] })} className="input" required>
              <option value="angebot">Angebot</option>
              <option value="gesuch">Gesuch</option>
              <option value="tausch">Zum Tausch anbieten</option>
            </select>
          </div>

          <div>
            <label htmlFor="post-category" className="mb-1.5 block text-[0.78rem] font-semibold">Kategorie *</label>
            <select id="post-category" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="input" required>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          {formData.type === 'tausch' && (
            <fieldset className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <legend className="mb-2 text-[0.78rem] font-semibold">Tauschdetails</legend>
              <div>
                <label htmlFor="post-offer" className="mb-1.5 block text-[0.78rem] font-semibold">Ich biete</label>
                <input id="post-offer" type="text" value={formData.offer} onChange={(e) => setFormData({ ...formData, offer: e.target.value })} className="input" />
              </div>
              <div>
                <label htmlFor="post-seek" className="mb-1.5 block text-[0.78rem] font-semibold">Ich suche</label>
                <input id="post-seek" type="text" value={formData.seek} onChange={(e) => setFormData({ ...formData, seek: e.target.value })} className="input" />
              </div>
            </fieldset>
          )}

          <div>
            <span className="mb-1.5 block text-[0.78rem] font-semibold">Bild (optional)</span>
            <ImageUpload onImageSelect={setImageFile} currentImage={editingPost?.image_url || null} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="post-community" className="mb-1.5 block text-[0.78rem] font-semibold">Gemeinschaft *</label>
              <select id="post-community" value={formData.community} onChange={(e) => setFormData({ ...formData, community: e.target.value as CommunityId })} className="input" required>
                {Object.entries(COMMUNITIES).map(([key, value]) => (
                  <option key={key} value={key}>{value.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="post-expires" className="mb-1.5 block text-[0.78rem] font-semibold">Gültig für *</label>
              <select id="post-expires" value={formData.expires_days} onChange={(e) => setFormData({ ...formData, expires_days: e.target.value })} className="input" required>
                <option value="7">7 Tage</option>
                <option value="14">14 Tage</option>
                <option value="30">30 Tage</option>
                <option value="60">60 Tage</option>
                <option value="90">90 Tage</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="post-contact-name" className="mb-1.5 block text-[0.78rem] font-semibold">Ihr Name *</label>
              <input id="post-contact-name" type="text" value={formData.contact_name} onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })} className="input" required />
            </div>
            <div>
              <label htmlFor="post-contact-info" className="mb-1.5 block text-[0.78rem] font-semibold">Kontakt *</label>
              <input id="post-contact-info" type="text" value={formData.contact_info} onChange={(e) => setFormData({ ...formData, contact_info: e.target.value })} className="input" required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-[1fr_auto]">
            <button type="submit" className="btn-primary">
              {editingPost ? 'Aktualisieren' : 'Erstellen'}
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
