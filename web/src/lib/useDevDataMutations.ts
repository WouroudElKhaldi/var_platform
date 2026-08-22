import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api-client'

/**
 * Compatibility shim over the real API.
 *
 * This used to write to `mocks/data/*.json` through a dev-only Vite plugin.
 * Now that the NestJS API owns the data, those file writes would be worse than
 * useless: a page would appear to save, then show stale content on reload
 * because nothing reads those files any more.
 *
 * So this keeps the old `createDevDataMutations(collection, queryKey)` signature
 * — letting a dozen dashboard pages keep working untouched — but routes each
 * call to the corresponding endpoint. Where an endpoint genuinely doesn't exist
 * yet, it throws with a message naming what's missing, rather than silently
 * pretending the write succeeded.
 *
 * Delete this file once every page calls a feature hook directly.
 */

interface CollectionRoutes {
  /** Base path, e.g. '/articles'. */
  base: string
  create?: (data: unknown) => Promise<unknown>
  update?: (id: string, data: unknown) => Promise<unknown>
  remove?: (id: string) => Promise<unknown>
  reorder?: (orderedIds: string[]) => Promise<unknown>
}

/** Standard REST: POST /x, PATCH /x/:id, DELETE /x/:id. */
function restCollection(base: string, options: { reorder?: boolean } = {}): CollectionRoutes {
  return {
    base,
    create: (data) => api.post(base, data),
    update: (id, data) => api.patch(`${base}/${id}`, data),
    remove: (id) => api.delete(`${base}/${id}`),
    reorder: options.reorder
      ? (orderedIds) => api.put(`${base}/reorder`, { orderedIds })
      : undefined,
  }
}

const ROUTES: Record<string, CollectionRoutes> = {
  categories: restCollection('/categories', { reorder: true }),
  verdicts: restCollection('/verdicts', { reorder: true }),
  tags: restCollection('/tags'),
  articles: restCollection('/articles'),
  resources: restCollection('/resources'),
  'fact-checks': restCollection('/fact-checks'),

  // Partial surfaces — the missing operations are absent by design, not oversight.
  submissions: {
    base: '/submissions',
    create: (data) => api.post('/submissions', data),
    update: (id, data) => api.patch(`/submissions/${id}`, data),
    // No delete: a report is a record of something the public sent in. It gets
    // rejected or archived via status, never erased.
  },
  workshops: {
    base: '/workshops',
    create: (data) => api.post('/workshops', data),
    update: (id, data) => api.patch(`/workshops/${id}`, data),
  },
  'static-pages': {
    base: '/static-pages',
    // No create/delete: these seven pages are fixed points in the site's
    // navigation, and a missing one would 404 a link in the header.
    update: (id, data) => api.patch(`/static-pages/${id}`, data),
  },
  comments: {
    base: '/comments',
    // Moderation has its own sub-route so the status change is auditable
    // separately from an ordinary edit.
    update: (id, data) => api.patch(`/comments/${id}/status`, data),
    remove: (id) => api.delete(`/comments/${id}`),
  },
  'error-reports': {
    base: '/error-reports',
    update: (id, data) => api.patch(`/error-reports/${id}`, data),
  },
  'contact-messages': {
    base: '/contact',
    update: (id, data) => api.patch(`/contact/${id}`, data),
  },
}

/** Collections whose backend module is out of the agreed scope. */
const NOT_YET_BUILT: Record<string, string> = {
  'email-templates': 'EmailModule is not built yet (deferred: no UI-independent way to prove it).',
  'team-members': 'Use the Users API (/users/:id/roles) — team members are user role assignments, not their own collection.',
  'newsletter-subscribers':
    'Subscribers are managed through /newsletter (subscribe/confirm/unsubscribe); there is no admin CRUD endpoint.',
}

function unsupported(collection: string, operation: string): never {
  const reason = NOT_YET_BUILT[collection]
  throw new Error(
    reason
      ? `Cannot ${operation} "${collection}": ${reason}`
      : `Cannot ${operation} "${collection}": no API endpoint is wired for this operation yet.`,
  )
}

export function createDevDataMutations<T extends { id: string }>(
  collection: string,
  queryKeyPrefix: string,
) {
  const routes = ROUTES[collection]

  function useCreate() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: async (data: Partial<T>) =>
        routes?.create ? ((await routes.create(data)) as T) : unsupported(collection, 'create in'),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  function useUpdate() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: async ({ id, data }: { id: string; data: Partial<T> }) =>
        routes?.update ? ((await routes.update(id, data)) as T) : unsupported(collection, 'update'),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  function useDelete() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: async (id: string) =>
        routes?.remove ? routes.remove(id) : unsupported(collection, 'delete from'),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  function useReorder() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: async (orderedIds: string[]) =>
        routes?.reorder ? routes.reorder(orderedIds) : unsupported(collection, 'reorder'),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  return { useCreate, useUpdate, useDelete, useReorder }
}
