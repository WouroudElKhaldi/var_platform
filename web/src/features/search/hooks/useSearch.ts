import { useQuery } from '@tanstack/react-query'
import { api, toQueryString } from '@/lib/api-client'
import type { Article, FactCheck, Resource, WorkshopEvent } from '@/types'

/** One fact-check hit. The API returns a trimmed projection, not the full record. */
export type SearchFactCheck = Pick<
  FactCheck,
  'id' | 'slug' | 'titleAr' | 'titleEn' | 'summaryAr' | 'summaryEn'
> & {
  verdict: { labelAr: string; labelEn: string; color: string } | null
}

export interface SearchResults {
  query: string
  totals: { factChecks: number; articles: number; resources: number; workshops: number }
  factChecks: SearchFactCheck[]
  articles: Pick<Article, 'id' | 'slug' | 'titleAr' | 'titleEn'>[]
  resources: Pick<Resource, 'id' | 'titleAr' | 'titleEn' | 'category'>[]
  workshops: (Pick<WorkshopEvent, 'id' | 'slug' | 'titleAr' | 'titleEn'> & { startsAt: string })[]
}

/**
 * Site-wide search against the API.
 *
 * Two guards keep this from hammering the server as someone types: it stays
 * disabled below two characters (the server rejects shorter queries anyway),
 * and results are held briefly so repeated keystrokes over the same prefix are
 * served from cache. Debouncing the input itself is the caller's job.
 */
export function useSearch(query: string, options: { enabled?: boolean } = {}) {
  const trimmed = query.trim()
  return useQuery({
    queryKey: ['search', trimmed],
    queryFn: () => api.get<SearchResults>(`/search${toQueryString({ q: trimmed })}`),
    enabled: (options.enabled ?? true) && trimmed.length >= 2,
    staleTime: 30 * 1000,
    // Keeps the previous result on screen while the next one loads, so the
    // overlay doesn't flash empty between keystrokes.
    placeholderData: (previous) => previous,
  })
}
