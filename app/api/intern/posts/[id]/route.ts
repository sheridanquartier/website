import { NextRequest, NextResponse } from 'next/server'
import { getInternalOwner, getInternalSession } from '@/lib/auth/internal'
import { validatePostPayload } from '@/lib/security/internalContent'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'
import { deletePost, getPostById, updatePost } from '@/lib/db/repositories/posts'
import type { PostRow } from '@/lib/db/types'

type AccessResult = { error: NextResponse } | { ownerId: string }

async function assertOwnership(id: string): Promise<AccessResult> {
  const session = await getInternalSession()
  const ownerId = await getInternalOwner()

  if (!session || !ownerId) {
    return { error: NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 }) }
  }

  let post: PostRow | null = null
  try {
    post = await getPostById(id)
  } catch {
    console.error('Eintrag konnte nicht geladen werden.')
    return { error: NextResponse.json({ error: 'Eintrag nicht gefunden' }, { status: 404 }) }
  }

  if (!post) {
    return { error: NextResponse.json({ error: 'Eintrag nicht gefunden' }, { status: 404 }) }
  }

  if (!post.creator_session_id || post.creator_session_id !== ownerId) {
    return {
      error: NextResponse.json(
        { error: 'Keine Berechtigung für diesen Eintrag' },
        { status: 403 },
      ),
    }
  }

  return { ownerId }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const crossOriginResponse = rejectCrossOriginRequest(request)
  if (crossOriginResponse) {
    return crossOriginResponse
  }

  const access = await assertOwnership(id)
  if ('error' in access) {
    return access.error
  }

  let requestBody: unknown
  try {
    requestBody = await request.json()
  } catch {
    return NextResponse.json({ error: 'Ungültige Anfrage' }, { status: 400 })
  }

  const body = validatePostPayload(requestBody)
  if (!body.success) {
    return NextResponse.json({ error: body.error }, { status: 400 })
  }

  try {
    const updated = await updatePost(id, access.ownerId, body.data)

    if (!updated) {
      return NextResponse.json({ error: 'Eintrag nicht gefunden' }, { status: 404 })
    }
  } catch {
    console.error('Eintrag konnte nicht gespeichert werden.')
    return NextResponse.json(
      { error: 'Eintrag konnte nicht gespeichert werden' },
      { status: 400 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const crossOriginResponse = rejectCrossOriginRequest(request)
  if (crossOriginResponse) {
    return crossOriginResponse
  }

  const access = await assertOwnership(id)
  if ('error' in access) {
    return access.error
  }

  try {
    const deleted = await deletePost(id, access.ownerId)

    if (!deleted) {
      return NextResponse.json({ error: 'Eintrag nicht gefunden' }, { status: 404 })
    }
  } catch {
    console.error('Eintrag konnte nicht gelöscht werden.')
    return NextResponse.json(
      { error: 'Eintrag konnte nicht gelöscht werden' },
      { status: 400 },
    )
  }

  return NextResponse.json({ success: true })
}
