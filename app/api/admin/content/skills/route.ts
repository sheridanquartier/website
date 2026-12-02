import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import { resolveReadCommunity } from '@/app/api/admin/_shared/community'
import { errorResponse, logServerError } from '@/app/api/admin/_shared/errors'
import type { TradeType } from '@/lib/db/types'
import { listTrades, SKILL_TYPES } from '@/lib/db/repositories/trades'

const SKILL_TYPE_FILTERS = new Set<string>(SKILL_TYPES)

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

  const requestedType = request.nextUrl.searchParams.get('type')

  if (requestedType && requestedType !== 'alle' && !SKILL_TYPE_FILTERS.has(requestedType)) {
    return errorResponse('Typ ist ungültig', 400)
  }

  try {
    const types =
      requestedType && requestedType !== 'alle'
        ? [requestedType as TradeType]
        : SKILL_TYPES

    const skills = await listTrades({
      community: community.community ?? undefined,
      types,
      limit: 100,
    })

    return NextResponse.json(skills)
  } catch (error) {
    logServerError('skill list', error)
    return errorResponse('Einträge konnten nicht geladen werden', 500)
  }
}
