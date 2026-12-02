import { buildProtectedFileUrl, extractUploadObjectKey } from '@/lib/storage/fileUrl'

interface UploadResponse {
  error?: string
  url?: string
  publicUrl?: string
}

async function uploadFileToProtectedStorage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch('/api/intern/upload-image', {
    method: 'POST',
    body: formData,
    credentials: 'same-origin',
  })

  let payload: UploadResponse | null = null

  try {
    payload = (await response.json()) as UploadResponse
  } catch {
    payload = null
  }

  const url = payload?.url ?? payload?.publicUrl

  if (!response.ok || !url) {
    throw new Error(payload?.error || 'Upload fehlgeschlagen')
  }

  return url
}

/**
 * Loads an image through the authenticated upload API. The optional bucket
 * argument is kept for backwards compatibility with existing UI callers; the
 * bucket is selected server-side and is always the private `uploads` bucket.
 */
export async function uploadImage(file: File, _legacyBucket?: string): Promise<string> {
  return uploadFileToProtectedStorage(file)
}

export async function uploadInternalImage(file: File): Promise<string> {
  return uploadFileToProtectedStorage(file)
}

/**
 * Deletes a stored image through the authenticated file API. Legacy remote
 * URLs are treated as read-only and are intentionally ignored.
 */
export async function deleteImage(url: string, _legacyBucket?: string): Promise<void> {
  const objectKey = extractUploadObjectKey(url)

  if (!objectKey) {
    return
  }

  const response = await fetch(buildProtectedFileUrl(objectKey), {
    method: 'DELETE',
    credentials: 'same-origin',
  })

  if (!response.ok) {
    throw new Error('Bild konnte nicht gelöscht werden')
  }
}
