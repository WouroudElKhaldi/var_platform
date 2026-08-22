import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString } from '@/lib/api-client'
import type { Category, Tag, Verdict } from '@/types'

/**
 * Topics, verdict labels and tags — now served by the API rather than the mock
 * JSON files.
 *
 * Query keys are unchanged from the mock-backed hooks (`['categories']`,
 * `['verdicts']`, `['tags']`) so every existing component and cache
 * invalidation keeps working without being touched.
 */

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories'),
    // Taxonomy changes rarely and is read on nearly every page; refetching it
    // on each mount is wasted traffic.
    staleTime: 5 * 60 * 1000,
  })
}

export function useVerdicts() {
  return useQuery({
    queryKey: ['verdicts'],
    queryFn: () => api.get<Verdict[]>('/verdicts'),
    staleTime: 5 * 60 * 1000,
  })
}

export function useTags() {
  return useQuery({
    queryKey: ['tags'],
    queryFn: () => api.get<Tag[]>('/tags'),
    staleTime: 5 * 60 * 1000,
  })
}

export function useVerdictCounts() {
  return useQuery({
    queryKey: ['verdicts', 'counts'],
    queryFn: () => api.get<{ verdict: Verdict; count: number }[]>('/verdicts/counts'),
  })
}

/* ---------------- mutations ---------------- */

/**
 * Generic CRUD hooks for one taxonomy collection.
 *
 * Mirrors the shape of the old `createDevDataMutations`, so the manager pages
 * that used it need only change which module they import from.
 */
function taxonomyMutations<T extends { id: string }>(collection: string, queryKey: string) {
  function useCreate() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: (data: Partial<T>) => api.post<T>(`/${collection}`, data),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKey] }),
    })
  }

  function useUpdate() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: ({ id, data }: { id: string; data: Partial<T> }) =>
        api.patch<T>(`/${collection}/${id}`, data),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKey] }),
    })
  }

  function useDelete() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: (id: string) => api.delete(`/${collection}/${id}`),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKey] }),
    })
  }

  /**
   * Sends the whole ordered list. The server persists positions in one
   * transaction, so unlike the old dev-data reorder there's no follow-up pass
   * to bring an `order` field back in line.
   */
  function useReorder() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: (orderedIds: string[]) => api.put<T[]>(`/${collection}/reorder`, { orderedIds }),
      onSuccess: () => qc.invalidateQueries({ queryKey: [queryKey] }),
    })
  }

  return { useCreate, useUpdate, useDelete, useReorder }
}

export const categoryMutations = taxonomyMutations<Category>('categories', 'categories')
export const verdictMutations = taxonomyMutations<Verdict>('verdicts', 'verdicts')
export const tagMutations = taxonomyMutations<Tag>('tags', 'tags')

/** Tags have no display order, so no reorder endpoint exists for them. */
export const { useCreate: useCreateTag, useUpdate: useUpdateTag, useDelete: useDeleteTag } =
  tagMutations

export { toQueryString }
