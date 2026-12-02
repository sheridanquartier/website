'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react'
import Modal from '@/components/Modal'
import ImageUpload from '@/components/ImageUpload'
import { slugify } from '@/lib/utils/slugify'
import { formatDate } from '@/lib/utils/dateFormat'
import { uploadImage, deleteImage } from '@/lib/utils/imageUpload'
import { COMMUNITIES, type CommunityId } from '@/lib/constants'
import { adminApiFetch, adminSession } from '@/app/api/admin/_shared/client'

interface BlogPost {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string | null
  image_url: string | null
  published: boolean
  published_at: string | null
  community: CommunityId
  created_at: string
}

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null)
  const [community, setCommunity] = useState<CommunityId>('sheridan-junia')
  const [communityFilter, setCommunityFilter] = useState<string>('alle')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [isSuperadmin, setIsSuperadmin] = useState(false)
  const [accessResolved, setAccessResolved] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    excerpt: ''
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

    if (!isSuperadmin) {
      params.set('community', community)
    } else if (communityFilter !== 'alle') {
      params.set('community', communityFilter)
    }

    const query = params.toString()
    const result = await adminApiFetch<BlogPost[]>(
      `/api/admin/content/blog${query ? `?${query}` : ''}`
    )

    if (result.ok) {
      setPosts(result.data)
    } else {
      console.error('Error fetching posts:', result.error)
    }

    setLoading(false)
  }, [communityFilter, community, isSuperadmin, accessResolved])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  const openCreateModal = () => {
    setEditingPost(null)
    setImageFile(null)
    setFormData({
      title: '',
      content: '',
      excerpt: ''
    })
    setIsModalOpen(true)
  }

  const openEditModal = (post: BlogPost) => {
    setEditingPost(post)
    setCommunity(post.community)
    setImageFile(null)
    setFormData({
      title: post.title,
      content: post.content,
      excerpt: post.excerpt || ''
    })
    setIsModalOpen(true)
  }

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault()
    await savePost(false)
  }

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault()
    await savePost(true)
  }

  const savePost = async (publish: boolean) => {
    try {
      let imageUrl: string | null = editingPost?.image_url || null

      // Wenn neues Bild hochgeladen wurde
      if (imageFile) {
        // Altes Bild löschen falls vorhanden
        if (editingPost?.image_url) {
          try {
            await deleteImage(editingPost.image_url)
          } catch (error) {
            console.error('Error deleting old image:', error)
          }
        }
        // Neues Bild hochladen
        imageUrl = await uploadImage(imageFile)
      }

      const slug = slugify(formData.title)

      const postData = {
        title: formData.title,
        slug,
        content: formData.content,
        excerpt: formData.excerpt || null,
        image_url: imageUrl,
        published: publish,
        community
      }

      const result = editingPost
        ? await adminApiFetch(`/api/admin/content/blog/${editingPost.id}`, {
            method: 'PATCH',
            body: JSON.stringify(postData),
          })
        : await adminApiFetch('/api/admin/content/blog', {
            method: 'POST',
            body: JSON.stringify(postData),
          })

      if (!result.ok) {
        console.error('Error saving post:', result.error)

        if (result.status === 409) {
          alert('Ein Beitrag mit diesem Titel existiert bereits')
        } else {
          alert(`Fehler beim Speichern: ${result.error}`)
        }

        return
      }

      setIsModalOpen(false)
      setImageFile(null)
      fetchPosts()
    } catch (error) {
      console.error('Unexpected error:', error)
      alert('Ein unerwarteter Fehler ist aufgetreten')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Beitrag wirklich löschen?')) return

    const result = await adminApiFetch(`/api/admin/content/blog/${id}`, {
      method: 'DELETE',
    })

    if (!result.ok) {
      console.error('Error deleting post:', result.error)
      alert('Fehler beim Löschen')
      return
    }

    fetchPosts()
  }

  const togglePublish = async (post: BlogPost) => {
    const newPublished = !post.published

    const result = await adminApiFetch(`/api/admin/content/blog/${post.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published: newPublished }),
    })

    if (!result.ok) {
      console.error('Error toggling publish:', result.error)
      alert('Fehler beim Aktualisieren')
      return
    }

    fetchPosts()
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Redaktion</p>
            <h1 className="mb-1.5 text-[1.5rem] font-bold leading-tight tracking-[-0.02em] sm:text-[1.8rem]">
              Blog verwalten
            </h1>
            <p className="mb-0 max-w-[48rem] text-[0.85rem] leading-relaxed text-[var(--color-text-muted)]">
              Beiträge verfassen, als Entwurf speichern und für die Gemeinschaft veröffentlichen.
            </p>
          </div>
          <button onClick={openCreateModal} className="btn-primary w-full shrink-0 sm:w-auto">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Neuer Beitrag
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4" aria-label="Beiträge filtern">
        <div className={`grid grid-cols-1 gap-3 ${isSuperadmin ? 'md:grid-cols-2' : ''}`}>
          {isSuperadmin && (
            <div>
              <label htmlFor="blog-community-filter" className="mb-1.5 block text-[0.75rem] font-semibold">
                Gemeinschaft
              </label>
              <select
                id="blog-community-filter"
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
            {loading ? 'Beiträge werden geladen …' : `${posts.length} ${posts.length === 1 ? 'Beitrag' : 'Beiträge'}`}
          </div>
        </div>
      </section>

      {!accessResolved || loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-[0.84rem] text-[var(--color-text-muted)]">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          Beiträge werden geladen …
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-10 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-primary)]">
            <Newspaper aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mb-1.5 text-[1.15rem] leading-tight">Noch keine Beiträge erstellt</h2>
          <p className="mb-4 text-[0.82rem] text-[var(--color-text-muted)]">
            Der erste Beitrag erscheint nach dem Veröffentlichen im öffentlichen Bereich.
          </p>
          <button onClick={openCreateModal} className="btn-primary text-[0.8rem]">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Beitrag erstellen
          </button>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {posts.map((post) => (
            <li key={post.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${
                        post.published
                          ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                          : 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]'
                      }`}
                    >
                      {post.published ? 'Veröffentlicht' : 'Entwurf'}
                    </span>
                    <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[0.62rem] font-semibold text-[var(--color-text-muted)]">
                      {COMMUNITIES[post.community].name}
                    </span>
                    <span className="text-[0.68rem] text-[var(--color-text-muted)]">
                      {post.published_at ? formatDate(post.published_at) : formatDate(post.created_at)}
                    </span>
                  </div>
                  <h2 className="mb-1 text-[1rem] font-semibold leading-snug">{post.title}</h2>
                  {post.excerpt && (
                    <p className="mb-0 line-clamp-2 text-[0.78rem] leading-relaxed text-[var(--color-text-muted)]">
                      {post.excerpt}
                    </p>
                  )}
                </div>

                <div className="grid shrink-0 grid-cols-3 gap-1.5 lg:grid-cols-1">
                  <button
                    onClick={() => togglePublish(post)}
                    className={post.published ? 'btn-secondary text-[0.74rem]' : 'btn-primary text-[0.74rem]'}
                  >
                    {post.published ? (
                      <>
                        <Undo2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Zurückziehen
                      </>
                    ) : (
                      <>
                        <Send aria-hidden="true" className="h-3.5 w-3.5" />
                        Veröffentlichen
                      </>
                    )}
                  </button>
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
          ))}
        </ul>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingPost ? 'Beitrag bearbeiten' : 'Neuer Beitrag'}
        size="full"
      >
        <form className="space-y-4">
          <div>
            <label htmlFor="blog-title" className="mb-1.5 block text-[0.78rem] font-semibold">Titel *</label>
            <input
              id="blog-title"
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="input"
              required
            />
            {formData.title && (
              <p className="mb-0 mt-1.5 text-[0.72rem] text-[var(--color-text-muted)]">
                Slug: {slugify(formData.title)}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="blog-excerpt" className="mb-1.5 block text-[0.78rem] font-semibold">Excerpt (Kurzbeschreibung)</label>
            <textarea
              id="blog-excerpt"
              value={formData.excerpt}
              onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
              className="input min-h-[80px]"
              placeholder="Kurze Zusammenfassung für die Übersicht …"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[0.78rem] font-semibold">Titelbild (optional)</span>
            <ImageUpload
              onImageSelect={setImageFile}
              currentImage={editingPost?.image_url || null}
            />
          </div>

          {isSuperadmin && (
            <div>
              <label htmlFor="blog-community" className="mb-1.5 block text-[0.78rem] font-semibold">Gemeinschaft *</label>
              <select
                id="blog-community"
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
            <label htmlFor="blog-content" className="mb-1.5 block text-[0.78rem] font-semibold">
              Inhalt (Markdown unterstützt) *
            </label>
            <textarea
              id="blog-content"
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="input min-h-[400px] font-mono text-sm"
              required
              placeholder="Markdown-Text hier eingeben...

Beispiele:
# Überschrift
## Unterüberschrift

**fett** und *kursiv*

- Liste
- Punkt 2

[Link](https://example.com)"
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-4 sm:flex-row">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="btn-secondary flex-1"
            >
              Als Entwurf speichern
            </button>
            <button
              type="button"
              onClick={handlePublish}
              className="btn-primary flex-1"
            >
              {editingPost?.published ? 'Aktualisieren' : 'Veröffentlichen'}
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
