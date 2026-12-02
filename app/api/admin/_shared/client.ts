export type AdminApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number }

/**
 * Same-origin admin fetch helper for the client management pages. It never
 * exposes database details: only the generic `error` string returned by the
 * server is surfaced to the UI.
 */
export async function adminApiFetch<T>(
  url: string,
  init: RequestInit = {},
): Promise<AdminApiResult<T>> {
  let response: Response

  try {
    const headers = new Headers(init.headers)

    if (typeof init.body === 'string' && !headers.has('content-type')) {
      headers.set('content-type', 'application/json')
    }

    response = await fetch(url, {
      ...init,
      headers,
      credentials: 'same-origin',
    })
  } catch {
    return { ok: false, error: 'Netzwerkfehler', status: 0 }
  }

  let payload: unknown = null
  const text = await response.text()

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const error =
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : 'Die Anfrage ist fehlgeschlagen'

    return { ok: false, error, status: response.status }
  }

  return { ok: true, data: payload as T }
}

export interface AdminSessionInfo {
  role: 'community_admin' | 'superadmin'
  community: 'sheridan-junia' | 'wagnisshare' | 'wogenau' | null
  isCommunityAdmin: boolean
  isSuperadmin: boolean
}

export function adminSession(): Promise<AdminApiResult<AdminSessionInfo>> {
  return adminApiFetch<AdminSessionInfo>('/api/admin/content/session')
}
