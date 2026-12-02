import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import { resolveReadCommunity, resolveWriteCommunity } from '@/app/api/admin/_shared/community'
import {
  errorResponse,
  logServerError,
  readJsonObject,
} from '@/app/api/admin/_shared/errors'
import { validateLendCreate } from '@/app/api/admin/_shared/validation'
import { createLendItem, listLendItems } from '@/lib/db/repositories/lend'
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
    const items = await listLendItems({
      community: community.community ?? undefined,
      limit: 100,
    })

    return NextResponse.json(items)
  } catch (error) {
    logServerError('lend list', error)
    return errorResponse('Artikel konnten nicht geladen werden', 500)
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

  const payload = validateLendCreate(body.value)

  if (!payload.ok) {
    return errorResponse(payload.error, 400)
  }

  try {
    const item = await createLendItem({
      ...payload.value,
      community: community.community!,
      created_by: auth.actor.user.id,
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    logServerError('lend create', error)
    return errorResponse('Artikel konnte nicht gespeichert werden', 500)
  }
}
