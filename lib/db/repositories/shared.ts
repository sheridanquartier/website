export const DEFAULT_LIMIT = 50
export const MAX_LIMIT = 100

export type PaginationInput = {
  limit?: number
  offset?: number
}

export type ResolvedPagination = {
  limit: number
  offset: number
}

/**
 * Clamp caller-provided pagination so repositories always emit bounded SQL.
 */
export function resolvePagination(input: PaginationInput = {}): ResolvedPagination {
  const requestedLimit = Number.isFinite(input.limit) ? Math.trunc(input.limit as number) : DEFAULT_LIMIT
  const requestedOffset = Number.isFinite(input.offset) ? Math.trunc(input.offset as number) : 0

  return {
    limit: Math.min(MAX_LIMIT, Math.max(1, requestedLimit)),
    offset: Math.max(0, requestedOffset),
  }
}

export function addParam(params: unknown[], value: unknown): string {
  params.push(value)
  return `$${params.length}`
}

export function isPgErrorWithCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  )
}

export function firstOrNull<T>(rows: T[]): T | null {
  return rows.length > 0 ? rows[0] : null
}
