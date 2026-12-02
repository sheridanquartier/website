import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import {
  adminDeleteLendItem,
  adminUpdateLendItem,
} from '@/app/api/admin/_shared/adminContentRepository'
import { rejectRowCommunity, resolveWriteCommunity } from '@/app/api/admin/_shared/community'
import {
  errorResponse,
  logServerError,
  readJsonObject,
} from '@/app/api/admin/_shared/errors'
import { isUuid, validateLendUpdate } from '@/app/api/admin/_shared/validation'
import type { LendItemUpdateInput } from '@/lib/db/types'
import { getLendItemById } from '@/lib/db/repositories/lend'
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
    return errorResponse('Artikel nicht gefunden', 404)
  }

  const body = await readJsonObject(request)

  if (!body.ok) {
    return body.response
  }

  try {
    const existing = await getLendItemById(id)

    if (!existing) {
      return errorResponse('Artikel nicht gefunden', 404)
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

    const payload = validateLendUpdate(body.value)

    if (!payload.ok) {
      return errorResponse(payload.error, 400)
    }

    const updateInput: LendItemUpdateInput = { ...payload.value }

    if (communityProvided && community.community) {
      updateInput.community = community.community
    }

    if (Object.keys(updateInput).length === 0) {
      return NextResponse.json(existing)
    }

    const updated = await adminUpdateLendItem(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
      updateInput,
    )

    if (!updated) {
      return errorResponse('Artikel nicht gefunden', 404)
    }

    return NextResponse.json(updated)
  } catch (error) {
    logServerError('lend update', error)
    return errorResponse('Artikel konnte nicht gespeichert werden', 500)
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
    return errorResponse('Artikel nicht gefunden', 404)
  }

  try {
    const existing = await getLendItemById(id)

    if (!existing) {
      return errorResponse('Artikel nicht gefunden', 404)
    }

    const communityResponse = rejectRowCommunity(auth.actor.access, existing.community)

    if (communityResponse) {
      return communityResponse
    }

    const deleted = await adminDeleteLendItem(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
    )

    if (!deleted) {
      return errorResponse('Artikel nicht gefunden', 404)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    logServerError('lend delete', error)
    return errorResponse('Artikel konnte nicht gelöscht werden', 500)
  }
}
