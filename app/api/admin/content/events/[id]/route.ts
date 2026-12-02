import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import {
  adminDeleteEvent,
  adminUpdateEvent,
} from '@/app/api/admin/_shared/adminContentRepository'
import { rejectRowCommunity, resolveWriteCommunity } from '@/app/api/admin/_shared/community'
import {
  errorResponse,
  logServerError,
  readJsonObject,
} from '@/app/api/admin/_shared/errors'
import {
  isUuid,
  validateEventRange,
  validateEventUpdate,
} from '@/app/api/admin/_shared/validation'
import type { EventUpdateInput } from '@/lib/db/types'
import { getEventById } from '@/lib/db/repositories/events'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, context: RouteContext) {
  const crossOriginResponse = rejectCrossOriginRequest(request)

  if (crossOriginResponse) {
    return crossOriginResponse
  }

  const auth = await requireAdmin()

  if (!auth.ok) {
    return auth.response
  }

  const { id } = await context.params

  if (!isUuid(id)) {
    return errorResponse('Event nicht gefunden', 404)
  }

  const body = await readJsonObject(request)

  if (!body.ok) {
    return body.response
  }

  try {
    const existing = await getEventById(id)

    if (!existing) {
      return errorResponse('Event nicht gefunden', 404)
    }

    const communityResponse = rejectRowCommunity(auth.actor.access, existing.community)

    if (communityResponse) {
      return communityResponse
    }

    const communityProvided = Object.prototype.hasOwnProperty.call(body.value, 'community')
    const community = resolveWriteCommunity(auth.actor.access, body.value.community)

    if (!community.ok) {
      return community.response
    }

    const payload = validateEventUpdate(body.value)

    if (!payload.ok) {
      return errorResponse(payload.error, 400)
    }

    const mergedStart = payload.value.starts_at ?? existing.starts_at.toISOString()
    const mergedEnd = Object.prototype.hasOwnProperty.call(payload.value, 'ends_at')
      ? (payload.value.ends_at ?? null)
      : existing.ends_at
        ? existing.ends_at.toISOString()
        : null

    const rangeError = validateEventRange(mergedStart, mergedEnd)

    if (rangeError) {
      return errorResponse(rangeError, 400)
    }

    const updateInput: EventUpdateInput = { ...payload.value }

    if (communityProvided && community.community) {
      updateInput.community = community.community
    }

    if (Object.keys(updateInput).length === 0) {
      return NextResponse.json(existing)
    }

    const updated = await adminUpdateEvent(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
      updateInput,
    )

    if (!updated) {
      return errorResponse('Event nicht gefunden', 404)
    }

    return NextResponse.json(updated)
  } catch (error) {
    logServerError('event update', error)
    return errorResponse('Event konnte nicht gespeichert werden', 500)
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const crossOriginResponse = rejectCrossOriginRequest(request)

  if (crossOriginResponse) {
    return crossOriginResponse
  }

  const auth = await requireAdmin()

  if (!auth.ok) {
    return auth.response
  }

  const { id } = await context.params

  if (!isUuid(id)) {
    return errorResponse('Event nicht gefunden', 404)
  }

  try {
    const existing = await getEventById(id)

    if (!existing) {
      return errorResponse('Event nicht gefunden', 404)
    }

    const communityResponse = rejectRowCommunity(auth.actor.access, existing.community)

    if (communityResponse) {
      return communityResponse
    }

    const deleted = await adminDeleteEvent(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
    )

    if (!deleted) {
      return errorResponse('Event nicht gefunden', 404)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    logServerError('event delete', error)
    return errorResponse('Event konnte nicht gelöscht werden', 500)
  }
}
