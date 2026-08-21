import type { StaticPage } from '@/types'
import staticPagesData from './data/static-pages.json'

// Backed by data/static-pages.json — the dashboard's Pages editor writes to
// that file through the dev-only write layer (vite-plugins/dev-data-api.ts),
// so this is live-editable content, not a fixed fixture. Replaces the copy
// that used to be hardcoded in locales/*/static.json.
export const mockStaticPages = staticPagesData as StaticPage[]

export function findStaticPage(slug: string): StaticPage | undefined {
  return mockStaticPages.find((page) => page.slug === slug)
}
