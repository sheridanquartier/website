import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import {
  adminDeleteTrade,
  adminUpdateTrade,
} from '@/app/api/admin/_shared/adminContentRepository'
import { rejectRowCommunity, resolveWriteCommunity } from '@/app/api/admin/_shared/community'
import {
  errorResponse,
  logServerError,
  readJsonObject,
} from '@/app/api/admin/_shared/errors'
import { isUuid, validateSkillUpdate } from '@/app/api/admin/_shared/validation'
import type { TradeUpdateInput } from '@/lib/db/types'
import { getTradeById } from '@/lib/db/repositories/trades'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'

const SKILL_TYPES = new Set<string>(['skill-angebot', 'skill-gesuch'])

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
    return errorResponse('Eintrag nicht gefunden', 404)
  }

  const body = await readJsonObject(request)

  if (!body.ok) {
    return body.response
  }

  try {
    const existing = await getTradeById(id)

    if (!existing || !SKILL_TYPES.has(existing.type)) {
      return errorResponse('Eintrag nicht gefunden', 404)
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

    const payload = validateSkillUpdate(body.value)

    if (!payload.ok) {
      return errorResponse(payload.error, 400)
    }

    const updateInput: TradeUpdateInput = { ...payload.value }

    if (communityProvided && community.community) {
      updateInput.community = community.community
    }

    const finalType = payload.value.type ?? existing.type

    if (finalType === 'skill-angebot') {
      updateInput.seek = null
    } else {
      updateInput.offer = null
    }

    if (Object.keys(updateInput).length === 0) {
      return NextResponse.json(existing)
    }

    const updated = await adminUpdateTrade(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
      updateInput,
    )

    if (!updated) {
      return errorResponse('Eintrag nicht gefunden', 404)
    }

    return NextResponse.json(updated)
  } catch (error) {
    logServerError('skill update', error)
    return errorResponse('Eintrag konnte nicht gespeichert werden', 500)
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
    return errorResponse('Eintrag nicht gefunden', 404)
  }

  try {
    const existing = await getTradeById(id)

    if (!existing || !SKILL_TYPES.has(existing.type)) {
      return errorResponse('Eintrag nicht gefunden', 404)
    }

    const communityResponse = rejectRowCommunity(auth.actor.access, existing.community)

    if (communityResponse) {
      return communityResponse
    }

    const deleted = await adminDeleteTrade(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
    )

    if (!deleted) {
      return errorResponse('Eintrag nicht gefunden', 404)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    logServerError('skill delete', error)
    return errorResponse('Eintrag konnte nicht gelöscht werden', 500)
  }
}
