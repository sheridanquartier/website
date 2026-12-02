import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'
import {
  adminDeleteBlogPost,
  adminUpdateBlogPost,
} from '@/app/api/admin/_shared/adminContentRepository'
import { rejectRowCommunity, resolveWriteCommunity } from '@/app/api/admin/_shared/community'
import {
  errorResponse,
  isUniqueViolation,
  logServerError,
  readJsonObject,
} from '@/app/api/admin/_shared/errors'
import { isUuid, validateBlogUpdate } from '@/app/api/admin/_shared/validation'
import type { BlogPostUpdateInput } from '@/lib/db/types'
import { getBlogPostById, isBlogSlugTaken } from '@/lib/db/repositories/blog'
import { rejectCrossOriginRequest } from '@/lib/security/csrf'
import { slugify } from '@/lib/utils/slugify'

const DUPLICATE_SLUG = 'Ein Beitrag mit diesem Titel existiert bereits'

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
    return errorResponse('Beitrag nicht gefunden', 404)
  }

  const body = await readJsonObject(request)

  if (!body.ok) {
    return body.response
  }

  try {
    const existing = await getBlogPostById(id)

    if (!existing) {
      return errorResponse('Beitrag nicht gefunden', 404)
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

    const payload = validateBlogUpdate(body.value)

    if (!payload.ok) {
      return errorResponse(payload.error, 400)
    }

    const updateInput: BlogPostUpdateInput = { ...payload.value }

    if (communityProvided && community.community) {
      updateInput.community = community.community
    }

    if (payload.value.title !== undefined) {
      const slug = slugify(payload.value.title)

      if (!slug) {
        return errorResponse('Titel ist ungültig', 400)
      }

      if (await isBlogSlugTaken(slug, id)) {
        return errorResponse(DUPLICATE_SLUG, 409)
      }

      updateInput.slug = slug
    }

    if (Object.keys(updateInput).length === 0) {
      return NextResponse.json(existing)
    }

    const updated = await adminUpdateBlogPost(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
      updateInput,
    )

    if (!updated) {
      return errorResponse('Beitrag nicht gefunden', 404)
    }

    return NextResponse.json(updated)
  } catch (error) {
    if (isUniqueViolation(error)) {
      return errorResponse(DUPLICATE_SLUG, 409)
    }

    logServerError('blog update', error)
    return errorResponse('Beitrag konnte nicht gespeichert werden', 500)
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
    return errorResponse('Beitrag nicht gefunden', 404)
  }

  try {
    const existing = await getBlogPostById(id)

    if (!existing) {
      return errorResponse('Beitrag nicht gefunden', 404)
    }

    const communityResponse = rejectRowCommunity(auth.actor.access, existing.community)

    if (communityResponse) {
      return communityResponse
    }

    const deleted = await adminDeleteBlogPost(
      id,
      auth.actor.access.isSuperadmin ? null : auth.actor.community,
    )

    if (!deleted) {
      return errorResponse('Beitrag nicht gefunden', 404)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    logServerError('blog delete', error)
    return errorResponse('Beitrag konnte nicht gelöscht werden', 500)
  }
}
