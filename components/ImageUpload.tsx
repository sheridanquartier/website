'use client'

import { useId, useState } from 'react'
import Image from 'next/image'
import { ImagePlus, Trash2 } from 'lucide-react'

interface ImageUploadProps {
  onImageSelect: (file: File | null) => void
  currentImage?: string | null
}

const MAX_FILE_SIZE = 1048576 // 1 MB in Bytes

export default function ImageUpload({ onImageSelect, currentImage }: ImageUploadProps) {
  const inputId = useId()
  const hintId = useId()
  const errorId = useId()
  const [preview, setPreview] = useState<string | null>(currentImage || null)
  const [error, setError] = useState<string>('')

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    setError('')

    if (!file) {
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError(
        'Das Bild ist zu groß. Bitte wähle ein Bild unter 1 MB. ' +
          'Du kannst es z.B. unter squoosh.app verkleinern.'
      )
      e.target.value = ''
      return
    }

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setError('Bitte wähle ein Bild im Format JPG, PNG oder WebP.')
      e.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      setPreview(reader.result as string)
    }
    reader.readAsDataURL(file)

    onImageSelect(file)
  }

  const handleRemove = () => {
    setPreview(null)
    setError('')
    onImageSelect(null)
  }

  return (
    <div className="space-y-3">
      {!preview ? (
        <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-3.5">
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={handleFileSelect}
            className="sr-only"
            aria-describedby={`${hintId}${error ? ` ${errorId}` : ''}`}
          />
          <label
            htmlFor={inputId}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3.5 text-[0.82rem] font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-surface-muted)] focus-within:outline-none focus-within:ring-2 focus-within:ring-[var(--color-focus)]"
          >
            <ImagePlus aria-hidden="true" className="h-4 w-4" />
            Bild hinzufügen
          </label>
          <p id={hintId} className="mb-0 mt-2 text-[0.7rem] leading-relaxed text-[var(--color-text-muted)]">
            Optional · JPG, PNG oder WebP · Max. 1 MB
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
          <div className="relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-lg border border-[var(--color-border)]">
            <Image
              src={preview}
              alt="Vorschau des ausgewählten Bildes"
              fill
              sizes="104px"
              className="object-cover"
              unoptimized
            />
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-[0.8rem] font-semibold text-[var(--color-error)] transition-colors hover:bg-[var(--color-error-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
            Bild entfernen
          </button>
        </div>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mb-0 rounded-lg border border-[var(--color-error)] bg-[var(--color-error-soft)] px-3.5 py-2.5 text-[0.78rem] leading-relaxed text-[var(--color-error)]"
        >
          {error}
        </p>
      )}
    </div>
  )
}
