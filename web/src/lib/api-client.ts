/**
 * Typed client for the NestJS API.
 *
 * Replaces the dev-only file-write layer (`dev-data-client.ts`) that stood in
 * while the backend was being built. Two things it centralises:
 *
 * - **Auth**: `credentials: 'include'` on every request, so the Better Auth
 *   session cookie travels with it. Without this, every staff call 401s in a
 *   way that looks like a permissions bug rather than a missing cookie.
 *
 * - **Errors**: the API returns one envelope shape for every failure
 *   (`{ statusCode, error, message }`). `ApiError` preserves all three, so a
 *   caller can branch on `error` (a stable machine code) and show `message`
 *   without every call site re-parsing a response body.
 */

const BASE = '/api/v1'

/** Mirrors AllExceptionsFilter's envelope on the server. */
export class ApiError extends Error {
  readonly statusCode: number
  /** Stable machine-readable code, e.g. 'FORBIDDEN'. Safe to branch on. */
  readonly code: string
  /** Field-level messages when validation failed, otherwise a single string. */
  readonly details: string | string[]

  constructor(statusCode: number, code: string, details: string | string[]) {
    super(Array.isArray(details) ? details.join('; ') : details)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }

  /** True when the caller isn't signed in — distinct from lacking permission. */
  get isUnauthenticated() {
    return this.statusCode === 401
  }

  /** True when signed in but not allowed. Worth showing differently to a 401. */
  get isForbidden() {
    return this.statusCode === 403
  }
}

/** The envelope every list endpoint returns. */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

type QueryValue = string | number | boolean | undefined | null

/** Drops undefined/null so optional filters don't become "?status=undefined". */
export function toQueryString(params: Record<string, QueryValue> = {}): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    // Session cookie must travel with every request, including cross-port in dev.
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })

  if (!res.ok) {
    // A failure body should be the standard envelope, but a proxy error or a
    // crash before the filter runs can return HTML — fall back rather than
    // throwing a JSON parse error that hides the real status.
    const body = await res.json().catch(() => null)
    throw new ApiError(
      res.status,
      body?.error ?? 'ERROR',
      body?.message ?? `Request to ${path} failed (${res.status})`,
    )
  }

  // 204 No Content has no body to parse — deletes return this.
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),

  /**
   * Multipart upload. Deliberately does not set Content-Type — the browser has
   * to generate it with the multipart boundary, and setting it by hand produces
   * a request the server cannot parse.
   */
  upload: async <T>(path: string, file: File, params: Record<string, QueryValue> = {}) => {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${BASE}${path}${toQueryString(params)}`, {
      method: 'POST',
      credentials: 'include',
      body: form,
    })
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new ApiError(res.status, body?.error ?? 'ERROR', body?.message ?? 'Upload failed')
    }
    return res.json() as Promise<T>
  },
}
