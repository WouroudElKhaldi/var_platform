import { useQuery } from '@tanstack/react-query'
import { mockFactChecks, getFactCheckBySlug } from '@/mocks'
import type { FactCheck } from '@/types'

export interface FactCheckFilters {
  categorySlug?: string
  verdictId?: string
  query?: string
}

// Mock queryFn today — same shape a real `fetch('/api/v1/fact-checks')`-backed
// hook will have later (see the plan: "real API later, mock now").
async function fetchFactChecks(filters: FactCheckFilters): Promise<FactCheck[]> {
  let results = mockFactChecks.filter((fc) => fc.status === 'PUBLISHED')
  if (filters.categorySlug) {
    results = results.filter((fc) => fc.category?.slug === filters.categorySlug)
  }
  if (filters.verdictId) {
    results = results.filter((fc) => fc.verdict?.id === filters.verdictId)
  }
  if (filters.query) {
    const q = filters.query.toLowerCase()
    results = results.filter(
      (fc) => fc.titleAr.toLowerCase().includes(q) || fc.titleEn.toLowerCase().includes(q),
    )
  }
  return results.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

export function useFactChecks(filters: FactCheckFilters = {}) {
  return useQuery({
    queryKey: ['fact-checks', filters],
    queryFn: () => fetchFactChecks(filters),
  })
}

async function fetchFactCheckBySlug(slug: string): Promise<FactCheck | undefined> {
  return getFactCheckBySlug(slug)
}

export function useFactCheck(slug: string) {
  return useQuery({
    queryKey: ['fact-checks', slug],
    queryFn: () => fetchFactCheckBySlug(slug),
  })
}

export function useVerdictCounts() {
  return useQuery({
    queryKey: ['fact-checks', 'verdict-counts'],
    queryFn: async () => {
      const published = mockFactChecks.filter((fc) => fc.status === 'PUBLISHED')
      const counts = new Map<string, { verdict: FactCheck['verdict']; count: number }>()
      for (const fc of published) {
        if (!fc.verdict) continue
        const existing = counts.get(fc.verdict.id)
        counts.set(fc.verdict.id, { verdict: fc.verdict, count: (existing?.count ?? 0) + 1 })
      }
      return Array.from(counts.values())
    },
  })
}
