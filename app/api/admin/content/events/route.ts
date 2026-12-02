import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import { resolveReadCommunity, resolveWriteCommunity } from '@/app/api/admin/_shared/community'
import {
  errorResponse,
  logServerError,
  readJsonObject,
} from '@/app/api/admin/_shared/errors'
import { validateEventCreate } from '@/app/api/admin/_shared/validation'
import { createEvent, listEvents } from '@/lib/db/repositories/events'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'

export async function GET(request: NextRequest) {
  const auth = await requireAdmin()

  if (!auth.ok) {
    return auth.response
  }

  const community = resolveReadCommunity(
    auth.actor.access,
    request.nextUrl.searchParams.get('community'),
  )

  if (!community.ok) {
    return community.response
  }

  try {
    const events = await listEvents({
      community: community.community ?? undefined,
      limit: 100,
    })

    // Preserve the admin UI's newest-first ordering while the shared
    // repository keeps its ascending ordering for dashboard/upcoming use.
    return NextResponse.json(events.reverse())
  } catch (error) {
    logServerError('event list', error)
    return errorResponse('Events konnten nicht geladen werden', 500)
  }
}

export async function POST(request: NextRequest) {
  const crossOriginResponse = rejectCrossOriginRequest(request)

  if (crossOriginResponse) {
    return crossOriginResponse
  }

  const auth = await requireAdmin()

  if (!auth.ok) {
    return auth.response
  }

  const body = await readJsonObject(request)

  if (!body.ok) {
    return body.response
  }

  const community = resolveWriteCommunity(auth.actor.access, body.value.community, {
    required: true,
  })

  if (!community.ok) {
    return community.response
  }

  const payload = validateEventCreate(body.value)

  if (!payload.ok) {
    return errorResponse(payload.error, 400)
  }

  try {
    const event = await createEvent({
      ...payload.value,
      community: community.community!,
      created_by: auth.actor.user.id,
    })

    return NextResponse.json(event, { status: 201 })
  } catch (error) {
    logServerError('event create', error)
    return errorResponse('Event konnte nicht gespeichert werden', 500)
  }
}
