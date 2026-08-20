import type { FactCheck } from '@/types'
import factChecksData from './data/fact-checks.json'

// Backed by data/fact-checks.json — see taxonomy.ts for why.
export const mockFactChecks = factChecksData as FactCheck[]

export function getFactCheckBySlug(slug: string) {
  return mockFactChecks.find((fc) => fc.slug === slug)
}
