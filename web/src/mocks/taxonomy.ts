import type { Category, Verdict, Tag } from '@/types'
import categoriesData from './data/categories.json'
import verdictsData from './data/verdicts.json'
import tagsData from './data/tags.json'

// Backed by data/*.json — the dashboard's dev-only write layer (see
// vite-plugins/dev-data-api.ts) mutates those files directly, so this is
// live-editable data, not a fixed fixture. Verdict palette: greens for
// true-family, reds for false-family, gold/orange for misleading-family,
// purple for hate-speech/rights, gray/slate for unproven/myth/satire — kept
// distinct enough to scan at a glance.
export const mockCategories = categoriesData as Category[]
export const mockVerdicts = verdictsData as Verdict[]
export const mockTags = tagsData as Tag[]
