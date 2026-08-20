import type { Resource } from '@/types'
import resourcesData from './data/resources.json'

// Backed by data/resources.json — see taxonomy.ts for why.
export const mockResources = resourcesData as Resource[]
