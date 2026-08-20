import { useQuery } from '@tanstack/react-query'
import { mockArticles, getArticleBySlug } from '@/mocks'

export function useArticles() {
  return useQuery({
    queryKey: ['articles'],
    queryFn: async () => mockArticles.filter((a) => a.status === 'PUBLISHED'),
  })
}

export function useArticle(slug: string) {
  return useQuery({
    queryKey: ['articles', slug],
    queryFn: async () => getArticleBySlug(slug),
  })
}
