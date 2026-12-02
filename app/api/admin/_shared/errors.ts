import { NextResponse } from 'next/server'
import { isPgErrorWithCode } from '@/lib/db/repositories/shared'

export function errorResponse(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status })
}

export type JsonObject = Record<string, unknown>

export async function readJsonObject(
  request: Request,
): Promise<{ ok: true; value: JsonObject } | { ok: false; response: NextResponse }> {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return { ok: false, response: errorResponse('Ungültige Anfrage', 400) }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, response: errorResponse('Ungültige Anfrage', 400) }
  }

  return { ok: true, value: body as JsonObject }
}

/**
 * Logs only a stable error category/code. PostgreSQL errors can include host,
 * schema and credential-adjacent context that must never reach logs or output.
 */
export function logServerError(scope: string, error: unknown): void {
  const code = isPgErrorWithCode(error, '23505')
    ? '23505'
    : typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : 'unknown'

  console.error(`[admin-content] ${scope} failed (${code})`)
}

export function isUniqueViolation(error: unknown): boolean {
  return isPgErrorWithCode(error, '23505')
}
