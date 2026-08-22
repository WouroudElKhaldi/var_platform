import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'
import type { Article, ContentStatus } from '@/types'

export function useArticles(filters: { categoryId?: string; query?: string } = {}) {
  return useQuery({
    queryKey: ['articles', filters],
    queryFn: async () => {
      const qs = toQueryString({
        categoryId: filters.categoryId,
        q: filters.query,
        pageSize: 60,
      })
      const result = await api.get<Paginated<Article>>(`/articles${qs}`)
      return result.items
    },
  })
}

export function useArticle(slug: string) {
  return useQuery({
    queryKey: ['articles', slug],
    queryFn: () => api.get<Article>(`/articles/slug/${slug}`),
    enabled: Boolean(slug),
  })
}

/* ---------------- dashboard ---------------- */

export function useStaffArticles(filters: { status?: ContentStatus; query?: string } = {}) {
  return useQuery({
    queryKey: ['articles', 'manage', filters],
    queryFn: () =>
      api.get<Paginated<Article>>(
        `/articles/manage${toQueryString({ status: filters.status, q: filters.query, pageSize: 50 })}`,
      ),
  })
}

export function useStaffArticle(id: string) {
  return useQuery({
    queryKey: ['articles', 'manage', id],
    queryFn: () => api.get<Article>(`/articles/manage/${id}`),
    enabled: Boolean(id),
  })
}

/**
 * What the editor sends. Separate from `Article` for the same reason as
 * `FactCheckInput`: relationships are ids, and `slug`, `author`, `status` and
 * timestamps are server-owned — status in particular moves through the
 * transition endpoint, not this one.
 */
export interface ArticleInput {
  titleAr: string
  titleEn: string
  summaryAr?: string
  summaryEn?: string
  bodyAr: string
  bodyEn: string
  categoryId?: string
  coverImageUrl?: string
  videoUrl?: string
  originalNewsSummaryAr?: string
  originalNewsSummaryEn?: string
  originalNewsUrl?: string
  originalNewsOrigin?: 'SUBMISSION' | 'TEAM'
  originalNewsSubmittedByAr?: string
  originalNewsSubmittedByEn?: string
  seoTitleAr?: string
  seoTitleEn?: string
  seoDescriptionAr?: string
  seoDescriptionEn?: string
}

export function useCreateArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ArticleInput) => api.post<Article>('/articles', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  })
}

export function useUpdateArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ArticleInput> }) =>
      api.patch<Article>(`/articles/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  })
}

export function useTransitionArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContentStatus }) =>
      api.post<Article>(`/articles/${id}/transition`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  })
}

export function useDeleteArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/articles/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['articles'] }),
  })
}
