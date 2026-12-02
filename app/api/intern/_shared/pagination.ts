import { MAX_LIMIT } from '@/lib/db/repositories/shared'

type PageFetcher<T> = (options: { limit: number; offset: number }) => Promise<T[]>

/**
 * Collects every page from a repository list function. Repositories clamp each
 * page to `MAX_LIMIT`, so callers that previously fetched an unbounded list can
 * keep the same result set without duplicating pagination logic.
 */
export async function collectAllPages<T>(fetchPage: PageFetcher<T>): Promise<T[]> {
  const items: T[] = []
  let offset = 0

  for (;;) {
    const page = await fetchPage({ limit: MAX_LIMIT, offset })
    items.push(...page)

    if (page.length < MAX_LIMIT) {
      return items
    }

    offset += MAX_LIMIT
  }
}
