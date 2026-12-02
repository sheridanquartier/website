import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import { resolveReadCommunity, resolveWriteCommunity } from '@/app/api/admin/_shared/community'
import {
  errorResponse,
  isUniqueViolation,
  logServerError,
  readJsonObject,
} from '@/app/api/admin/_shared/errors'
import { validateBlogCreate } from '@/app/api/admin/_shared/validation'
import { createBlogPost, isBlogSlugTaken, listBlogPosts } from '@/lib/db/repositories/blog'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'
import { slugify } from '@/lib/utils/slugify'

const DUPLICATE_SLUG = 'Ein Beitrag mit diesem Titel existiert bereits'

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
    const posts = await listBlogPosts({
      community: community.community ?? undefined,
      limit: 100,
    })

    return NextResponse.json(posts)
  } catch (error) {
    logServerError('blog list', error)
    return errorResponse('Beiträge konnten nicht geladen werden', 500)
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

  const payload = validateBlogCreate(body.value)

  if (!payload.ok) {
    return errorResponse(payload.error, 400)
  }

  const slug = slugify(payload.value.title)

  if (!slug) {
    return errorResponse('Titel ist ungültig', 400)
  }

  try {
    if (await isBlogSlugTaken(slug)) {
      return errorResponse(DUPLICATE_SLUG, 409)
    }

    const post = await createBlogPost({
      ...payload.value,
      slug,
      community: community.community!,
      created_by: auth.actor.user.id,
    })

    return NextResponse.json(post, { status: 201 })
  } catch (error) {
    if (isUniqueViolation(error)) {
      return errorResponse(DUPLICATE_SLUG, 409)
    }

    logServerError('blog create', error)
    return errorResponse('Beitrag konnte nicht gespeichert werden', 500)
  }
}
