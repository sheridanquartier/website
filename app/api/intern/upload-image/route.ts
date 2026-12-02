import { NextRequest, NextResponse } from 'next/server'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'
import {
  contentTypeForImageType,
  detectImageType,
  mimeTypeMatchesImageType,
  sanitizeStorageFileName,
} from '@/lib/security/imageValidation'
import { resolveStorageActor } from '@/lib/storage/access'
import { buildProtectedFileUrl } from '@/lib/storage/fileUrl'
import { putImageObject } from '@/lib/storage/imageStorage'

export const runtime = 'nodejs'

const MAX_FILE_SIZE = 1024 * 1024
const ALLOWED_DECLARED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const INVALID_IMAGE_ERROR = 'Bitte JPG, PNG oder WebP hochladen'

export async function POST(request: NextRequest) {
  const crossOriginResponse = rejectCrossOriginRequest(request)
  if (crossOriginResponse) {
    return crossOriginResponse
  }

  const authResult = await resolveStorageActor()

  if (!authResult.ok) {
    const status = authResult.reason === 'server_error' ? 500 : 401
    return NextResponse.json(
      { error: status === 500 ? 'Interner Serverfehler' : 'Nicht autorisiert' },
      { status }
    )
  }

  const actor = authResult.actor

  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Keine Datei gefunden' }, { status: 400 })
    }

    if (!ALLOWED_DECLARED_TYPES.has(file.type.toLowerCase())) {
      return NextResponse.json({ error: INVALID_IMAGE_ERROR }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'Das Bild ist zu groß. Maximal 1 MB.' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    if (buffer.length === 0 || buffer.length > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'Das Bild ist zu groß. Maximal 1 MB.' }, { status: 400 })
    }

    const detectedType = detectImageType(buffer)

    if (!detectedType || !mimeTypeMatchesImageType(file.type, detectedType)) {
      return NextResponse.json({ error: INVALID_IMAGE_ERROR }, { status: 400 })
    }

    const originalName = sanitizeStorageFileName(file.name)
    const objectKey = `${actor.namespace}/${actor.ownerSegment}/${Date.now()}-${originalName}.${detectedType}`

    await putImageObject({
      key: objectKey,
      body: buffer,
      contentType: contentTypeForImageType(detectedType),
    })

    // Persist only a canonical same-origin relative path. Storing an absolute
    // origin would bake localhost or a deployment host into content rows.
    const protectedUrl = buildProtectedFileUrl(objectKey)

    return NextResponse.json({ url: protectedUrl, publicUrl: protectedUrl })
  } catch (error) {
    console.error('Upload request failed:', error)
    return NextResponse.json({ error: 'Upload fehlgeschlagen' }, { status: 500 })
  }
}
