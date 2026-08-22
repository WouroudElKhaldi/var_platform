import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api-client'
import type { StaticPage } from '@/types'

export function useStaticPages() {
  return useQuery({
    queryKey: ['static-pages'],
    queryFn: () => api.get<StaticPage[]>('/static-pages'),
  })
}

/**
 * One page by slug.
 *
 * A missing page is a 404 from the API, which react-query surfaces as an error
 * rather than data — so `data` is either a real page or undefined, and the view
 * distinguishes "loading" from "no such page" via `isPending`/`isError`.
 */
export function useStaticPage(slug: string) {
  return useQuery({
    queryKey: ['static-pages', slug],
    queryFn: () => api.get<StaticPage>(`/static-pages/slug/${slug}`),
    enabled: Boolean(slug),
    // A renamed or missing page will never resolve by retrying.
    retry: false,
  })
}

export function useUpdateStaticPage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<StaticPage> }) =>
      api.patch<StaticPage>(`/static-pages/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['static-pages'] }),
  })
}
