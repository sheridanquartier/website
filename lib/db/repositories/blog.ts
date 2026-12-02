import { query } from '@/lib/db/pool'
import type {
  BlogPostCreateInput,
  BlogPostRow,
  BlogPostUpdateInput,
  Community,
} from '@/lib/db/types'
import {
  encodeUploadObjectKey,
  extractProtectedFileReferenceKey,
  isSafeUploadObjectKey,
  PROTECTED_FILE_PATH_PREFIX,
  resolveSiteOrigin,
} from '@/lib/storage/fileUrl'
import {
  addParam,
  firstOrNull,
  resolvePagination,
  type PaginationInput,
} from './shared'

const BLOG_COLUMNS = [
  'id',
  'title',
  'slug',
  'content',
  'excerpt',
  'image_url',
  'published',
  'published_at',
  'community',
  'created_by',
  'created_at',
  'updated_at',
].join(', ')

export type BlogListOptions = PaginationInput & {
  community?: Community
  published?: boolean
}

export async function listBlogPosts(options: BlogListOptions = {}): Promise<BlogPostRow[]> {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  if (options.published !== undefined) {
    conditions.push(`published = ${addParam(params, options.published)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query<BlogPostRow>(
    `SELECT ${BLOG_COLUMNS}
       FROM blog_posts
       ${where}
      ORDER BY created_at DESC, id DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function listPublishedBlogPosts(
  options: PaginationInput & { community?: Community } = {},
): Promise<BlogPostRow[]> {
  const params: unknown[] = []
  const conditions = ['published = TRUE']

  if (options.community) {
    conditions.push(`community = ${addParam(params, options.community)}`)
  }

  const { limit, offset } = resolvePagination(options)
  const limitParam = addParam(params, limit)
  const offsetParam = addParam(params, offset)

  const { rows } = await query<BlogPostRow>(
    `SELECT ${BLOG_COLUMNS}
       FROM blog_posts
      WHERE ${conditions.join(' AND ')}
      ORDER BY published_at DESC NULLS LAST, created_at DESC, id DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  )

  return rows
}

export async function getBlogPostById(id: string): Promise<BlogPostRow | null> {
  const { rows } = await query<BlogPostRow>(
    `SELECT ${BLOG_COLUMNS} FROM blog_posts WHERE id = $1 LIMIT 1`,
    [id],
  )

  return firstOrNull(rows)
}

export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPostRow | null> {
  const { rows } = await query<BlogPostRow>(
    `SELECT ${BLOG_COLUMNS}
       FROM blog_posts
      WHERE slug = $1 AND published = TRUE
      LIMIT 1`,
    [slug],
  )

  return firstOrNull(rows)
}

/**
 * Reports whether a private upload object is currently referenced as the image
 * of a published blog post.
 *
 * Canonical relative `/api/files/{key}` rows are always compared directly.
 * Legacy absolute rows are accepted only when the authority matches the
 * configured site origin; an arbitrary foreign authority is never stripped.
 * The key itself is never interpolated into the SQL string.
 */
export async function isPublishedBlogImageReferenced(objectKey: string): Promise<boolean> {
  if (!isSafeUploadObjectKey(objectKey)) {
    return false
  }

  const allowedOrigin = resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL)
  const canonicalPath = `${PROTECTED_FILE_PATH_PREFIX}${encodeUploadObjectKey(objectKey)}`
  const legacyAbsolutePrefix = `${allowedOrigin}${canonicalPath}`

  const { rows } = await query<{ image_url: string }>(
    `SELECT image_url
       FROM blog_posts
      WHERE published = TRUE
        AND image_url IS NOT NULL
        AND (image_url = $1 OR image_url LIKE $2)`,
    [canonicalPath, `${legacyAbsolutePrefix}%`],
  )

  // Re-check every candidate in application code so only a canonical relative
  // reference or an exact same-origin legacy URL can authorize the object.
  return rows.some(
    (row) => extractProtectedFileReferenceKey(row.image_url, allowedOrigin) === objectKey,
  )
}

export async function isBlogSlugTaken(slug: string, excludeId?: string): Promise<boolean> {
  const params: unknown[] = [slug]
  let excludeClause = ''

  if (excludeId) {
    excludeClause = 'AND id <> $2'
    params.push(excludeId)
  }

  const { rows } = await query<{ exists: boolean }>(
    `SELECT EXISTS(
       SELECT 1 FROM blog_posts WHERE slug = $1 ${excludeClause}
     ) AS exists`,
    params,
  )

  return rows[0]?.exists === true
}

export async function createBlogPost(input: BlogPostCreateInput): Promise<BlogPostRow> {
  const { rows } = await query<BlogPostRow>(
    `INSERT INTO blog_posts (
       title, slug, content, excerpt, image_url, published, published_at,
       community, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${BLOG_COLUMNS}`,
    [
      input.title,
      input.slug,
      input.content,
      input.excerpt ?? null,
      input.image_url ?? null,
      input.published ?? false,
      input.published_at ?? null,
      input.community,
      input.created_by,
    ],
  )

  return rows[0]
}

/**
 * Ownership is enforced in SQL: only the creator row is updated. The database
 * is server-only; admin bypassing must be implemented by an explicit
 * application-level authorization check before calling a broader method.
 */
export async function updateBlogPost(
  id: string,
  createdBy: string,
  input: BlogPostUpdateInput,
): Promise<BlogPostRow | null> {
  const params: unknown[] = []
  const sets: string[] = []

  if (input.title !== undefined) sets.push(`title = ${addParam(params, input.title)}`)
  if (input.slug !== undefined) sets.push(`slug = ${addParam(params, input.slug)}`)
  if (input.content !== undefined) sets.push(`content = ${addParam(params, input.content)}`)
  if (input.excerpt !== undefined) sets.push(`excerpt = ${addParam(params, input.excerpt)}`)
  if (input.image_url !== undefined) sets.push(`image_url = ${addParam(params, input.image_url)}`)
  if (input.published !== undefined) sets.push(`published = ${addParam(params, input.published)}`)
  if (input.published_at !== undefined) {
    sets.push(`published_at = ${addParam(params, input.published_at)}`)
  }
  if (input.community !== undefined) sets.push(`community = ${addParam(params, input.community)}`)

  const idParam = addParam(params, id)
  const ownerParam = addParam(params, createdBy)

  if (sets.length === 0) {
    const { rows } = await query<BlogPostRow>(
      `SELECT ${BLOG_COLUMNS}
         FROM blog_posts
        WHERE id = ${idParam} AND created_by = ${ownerParam}
        LIMIT 1`,
      params,
    )

    return firstOrNull(rows)
  }

  const { rows } = await query<BlogPostRow>(
    `UPDATE blog_posts
        SET ${sets.join(', ')}
      WHERE id = ${idParam} AND created_by = ${ownerParam}
      RETURNING ${BLOG_COLUMNS}`,
    params,
  )

  return firstOrNull(rows)
}

export async function deleteBlogPost(id: string, createdBy: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM blog_posts WHERE id = $1 AND created_by = $2',
    [id, createdBy],
  )

  return (rowCount ?? 0) > 0
}
