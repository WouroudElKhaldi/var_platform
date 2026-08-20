// Client for the dev-only write API in vite-plugins/dev-data-api.ts — reads
// stay on the existing mock imports (web/src/mocks/*.ts, backed by
// data/*.json), this is only for the create/update/delete/reorder side.
// Only reachable when `vite dev` is running the plugin; there is nothing to
// call in a production build, by design (this whole mechanism is a
// deliberate, temporary stand-in for the real backend — see CLAUDE.md).
const BASE = '/__dev-api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.error ?? `Request to ${path} failed (${res.status})`)
  }
  return res.json()
}

export function createDevItem<T>(collection: string, data: Partial<T>) {
  return request<T>(`/${collection}`, { method: 'POST', body: JSON.stringify(data) })
}

export function updateDevItem<T>(collection: string, id: string, data: Partial<T>) {
  return request<T>(`/${collection}/${id}`, { method: 'PUT', body: JSON.stringify(data) })
}

export function deleteDevItem(collection: string, id: string) {
  return request<{ ok: true }>(`/${collection}/${id}`, { method: 'DELETE' })
}

export function reorderDevItems<T>(collection: string, orderedIds: string[]) {
  return request<T[]>(`/${collection}/reorder`, { method: 'POST', body: JSON.stringify(orderedIds) })
}
