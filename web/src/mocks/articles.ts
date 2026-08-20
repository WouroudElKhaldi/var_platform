import type { Article } from '@/types'
import articlesData from './data/articles.json'

// Backed by data/articles.json — see taxonomy.ts for why.
export const mockArticles = articlesData as Article[]

export function getArticleBySlug(slug: string) {
  return mockArticles.find((a) => a.slug === slug)
}
