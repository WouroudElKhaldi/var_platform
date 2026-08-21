import { useQuery } from '@tanstack/react-query'
import { mockStaticPages } from '@/mocks'
import type { StaticPage } from '@/types'

// Reads go through react-query against the static mock import, matching every
// other collection in the app — so the dashboard's write path (which
// invalidates ['static-pages']) refreshes the public pages without a reload.
export function useStaticPages() {
  return useQuery<StaticPage[]>({
    queryKey: ['static-pages'],
    queryFn: async () => mockStaticPages,
  })
}

/**
 * One page by slug. Returns `null` (not undefined) when the slug genuinely
 * isn't in the data, so a caller can tell "still loading" from "no such page"
 * and render a real empty state instead of a blank screen.
 */
export function useStaticPage(slug: string) {
  return useQuery<StaticPage | null>({
    queryKey: ['static-pages', slug],
    queryFn: async () => mockStaticPages.find((page) => page.slug === slug) ?? null,
  })
}
