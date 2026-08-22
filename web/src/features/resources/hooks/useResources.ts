import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'
import type { Resource } from '@/types'

export function useResources(filters: { category?: string; query?: string } = {}) {
  return useQuery({
    queryKey: ['resources', filters],
    queryFn: async () => {
      const qs = toQueryString({ category: filters.category, q: filters.query, pageSize: 60 })
      const result = await api.get<Paginated<Resource>>(`/resources${qs}`)
      return result.items
    },
  })
}

export function useResource(id: string) {
  return useQuery({
    queryKey: ['resources', id],
    queryFn: () => api.get<Resource>(`/resources/${id}`),
    enabled: Boolean(id),
  })
}

/** Distinct grouping labels, for the public page's filter chips. */
export function useResourceCategories() {
  return useQuery({
    queryKey: ['resources', 'categories'],
    queryFn: () => api.get<string[]>('/resources/categories'),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateResource() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Resource>) => api.post<Resource>('/resources', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resources'] }),
  })
}

export function useUpdateResource() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Resource> }) =>
      api.patch<Resource>(`/resources/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resources'] }),
  })
}

export function useDeleteResource() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/resources/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resources'] }),
  })
}
