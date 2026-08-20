import type { WorkshopEvent } from '@/types'
import workshopsData from './data/workshops.json'

// Backed by data/workshops.json — see taxonomy.ts for why.
export const mockWorkshops = workshopsData as WorkshopEvent[]

export function getWorkshopBySlug(slug: string) {
  return mockWorkshops.find((w) => w.slug === slug)
}
