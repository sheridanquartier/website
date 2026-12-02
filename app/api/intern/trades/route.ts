import { NextRequest, NextResponse } from 'next/server'
import { getInternalOwner, getInternalSession } from '@/lib/auth/internal'
import { validateTradePayload } from '@/lib/security/internalContent'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'
import { COMMUNITIES } from '@/lib/constants'
import {
  createTrade,
  listActiveSkills,
} from '@/lib/db/repositories/trades'
import type { Community, TradeRow } from '@/lib/db/types'
import { collectAllPages } from '../_shared/pagination'

const COMMUNITY_FILTERS = new Set(Object.keys(COMMUNITIES))

function toTradeResponse(row: TradeRow) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    offer: row.offer,
    seek: row.seek,
    image_url: row.image_url,
    community: row.community,
    contact_name: row.contact_name,
    contact_info: row.contact_info,
    expires_at: row.expires_at.toISOString(),
    created_at: row.created_at.toISOString(),
  }
}

export async function GET(request: NextRequest) {
  const session = await getInternalSession()

  if (!session) {
    return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const community = searchParams.get('community')

  if (community && community !== 'alle' && !COMMUNITY_FILTERS.has(community)) {
    return NextResponse.json({ error: 'Gemeinschaft ist ungültig' }, { status: 400 })
  }

  try {
    const rows = await collectAllPages((pagination) =>
      listActiveSkills({
        ...pagination,
        community:
          community && community !== 'alle' ? (community as Community) : undefined,
      }),
    )

    return NextResponse.json(rows.map(toTradeResponse))
  } catch {
    console.error('Einträge konnten nicht geladen werden.')
    return NextResponse.json(
      { error: 'Einträge konnten nicht geladen werden' },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  const crossOriginResponse = rejectCrossOriginRequest(request)
  if (crossOriginResponse) {
    return crossOriginResponse
  }

  const session = await getInternalSession()
  const ownerId = await getInternalOwner()

  if (!session || !ownerId) {
    return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 })
  }

  let requestBody: unknown
  try {
    requestBody = await request.json()
  } catch {
    return NextResponse.json({ error: 'Ungültige Anfrage' }, { status: 400 })
  }

  const body = validateTradePayload(requestBody)
  if (!body.success) {
    return NextResponse.json({ error: body.error }, { status: 400 })
  }

  try {
    const created = await createTrade({
      ...body.data,
      creator_session_id: ownerId,
    })

    return NextResponse.json({ id: created.id })
  } catch {
    console.error('Eintrag konnte nicht gespeichert werden.')
    return NextResponse.json(
      { error: 'Eintrag konnte nicht gespeichert werden' },
      { status: 400 },
    )
  }
}
