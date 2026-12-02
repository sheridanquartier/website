import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import { resolveReadCommunity } from '@/app/api/admin/_shared/community'
import { errorResponse, logServerError } from '@/app/api/admin/_shared/errors'
import type { PostType } from '@/lib/db/types'
import { listPosts } from '@/lib/db/repositories/posts'

const POST_TYPE_FILTERS = new Set<string>(['angebot', 'gesuch', 'tausch'])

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

  if (requestedType && requestedType !== 'alle' && !POST_TYPE_FILTERS.has(requestedType)) {
    return errorResponse('Typ ist ungültig', 400)
  }

  try {
    const posts = await listPosts({
      community: community.community ?? undefined,
      type:
        requestedType && requestedType !== 'alle' ? (requestedType as PostType) : undefined,
      limit: 100,
    })

    return NextResponse.json(posts)
  } catch (error) {
    logServerError('post list', error)
    return errorResponse('Einträge konnten nicht geladen werden', 500)
  }
}
