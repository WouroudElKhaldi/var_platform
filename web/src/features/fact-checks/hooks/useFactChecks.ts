import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'
import type { ContentStatus, FactCheck, Verdict } from '@/types'

export interface FactCheckFilters {
  categorySlug?: string
  verdictId?: string
  query?: string
  page?: number
  pageSize?: number
}

/**
 * Published fact-checks, from the API.
 *
 * The API paginates, but these hooks return a plain array so the existing
 * listing components keep working unchanged. Page metadata is available via
 * `useFactChecksPaginated` where a component actually needs it — worth adding
 * to the listing pages once real content volume makes one page insufficient.
 */
export function useFactChecks(filters: FactCheckFilters = {}) {
  return useQuery({
    queryKey: ['fact-checks', filters],
    queryFn: async () => {
      const qs = toQueryString({
        categorySlug: filters.categorySlug,
        verdictId: filters.verdictId,
        q: filters.query,
        page: filters.page,
        // Default well above the mock dataset so nothing silently disappears
        // from a listing that never had pagination controls.
        pageSize: filters.pageSize ?? 60,
      })
      const result = await api.get<Paginated<FactCheck>>(`/fact-checks${qs}`)
      return result.items
    },
  })
}

export function useFactChecksPaginated(filters: FactCheckFilters = {}) {
  return useQuery({
    queryKey: ['fact-checks', 'paginated', filters],
    queryFn: () => {
      const qs = toQueryString({
        categorySlug: filters.categorySlug,
        verdictId: filters.verdictId,
        q: filters.query,
        page: filters.page ?? 1,
        pageSize: filters.pageSize ?? 20,
      })
      return api.get<Paginated<FactCheck>>(`/fact-checks${qs}`)
    },
  })
}

export function useFactCheck(slug: string) {
  return useQuery({
    queryKey: ['fact-checks', slug],
    queryFn: () => api.get<FactCheck>(`/fact-checks/slug/${slug}`),
    enabled: Boolean(slug),
  })
}

export function useVerdictCounts() {
  return useQuery({
    queryKey: ['fact-checks', 'verdict-counts'],
    queryFn: async () => {
      const counts = await api.get<{ verdict: Verdict; count: number }[]>('/verdicts/counts')
      // The homepage widget links each verdict to its filtered listing, so a
      // verdict nobody has used yet would be a dead end.
      return counts.filter((c) => c.count > 0)
    },
  })
}

/* ---------------- dashboard ---------------- */

export interface StaffFactCheckFilters extends FactCheckFilters {
  status?: ContentStatus
  authorId?: string
}

/** Dashboard listing — every status, scoped server-side to what the caller may see. */
export function useStaffFactChecks(filters: StaffFactCheckFilters = {}) {
  return useQuery({
    queryKey: ['fact-checks', 'manage', filters],
    queryFn: () => {
      const qs = toQueryString({
        status: filters.status,
        categoryId: filters.categorySlug,
        verdictId: filters.verdictId,
        authorId: filters.authorId,
        q: filters.query,
        page: filters.page ?? 1,
        pageSize: filters.pageSize ?? 50,
      })
      return api.get<Paginated<FactCheck>>(`/fact-checks/manage${qs}`)
    },
  })
}

export function useStaffFactCheck(id: string) {
  return useQuery({
    queryKey: ['fact-checks', 'manage', id],
    queryFn: () => api.get<FactCheck>(`/fact-checks/manage/${id}`),
    enabled: Boolean(id),
  })
}

/**
 * What the editor sends — deliberately not `Partial<FactCheck>`.
 *
 * The write shape differs from the read model in ways that matter:
 * relationships are ids rather than nested objects, sources have no id yet, and
 * several fields are server-owned and rejected if sent. Typing this separately
 * is what makes "don't send `status` or `isPublishable`" a compile error rather
 * than a runtime 400.
 */
export interface FactCheckInput {
  titleAr: string
  titleEn: string
  summaryAr?: string
  summaryEn?: string
  claimBodyAr: string
  claimBodyEn: string
  responseBodyAr: string
  responseBodyEn: string
  categoryId?: string
  verdictId?: string
  submissionId?: string
  tagIds?: string[]
  coverImageUrl?: string
  videoUrl?: string
  seoTitleAr?: string
  seoTitleEn?: string
  seoDescriptionAr?: string
  seoDescriptionEn?: string
  sources?: {
    labelAr: string
    labelEn: string
    url: string
    type?: string
    archivedUrl?: string
    isRightOfReply?: boolean
    order?: number
  }[]
}

export function useCreateFactCheck() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: FactCheckInput) => api.post<FactCheck>('/fact-checks', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fact-checks'] }),
  })
}

export function useUpdateFactCheck() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<FactCheckInput> }) =>
      api.patch<FactCheck>(`/fact-checks/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fact-checks'] }),
  })
}

/**
 * Moves a fact-check through its lifecycle.
 *
 * Separate from `useUpdateFactCheck` because the server enforces the
 * publication bar and publish/review permissions only on this route — a status
 * sent through the general update endpoint would bypass both, and is rejected.
 */
export function useTransitionFactCheck() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: ContentStatus; note?: string }) =>
      api.post<FactCheck>(`/fact-checks/${id}/transition`, { status, note }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fact-checks'] }),
  })
}

export function useDeleteFactCheck() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/fact-checks/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fact-checks'] }),
  })
}
