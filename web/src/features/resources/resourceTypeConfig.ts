import { BarChart3, FileText, Link as LinkIcon, type LucideIcon } from 'lucide-react'
import type { Resource } from '@/types'

export interface ResourceTypeVisual {
  icon: LucideIcon
  /** icon-tile background + foreground classes */
  tileClass: string
  /** translation key under the `resources` namespace, e.g. resources.json `category.guide` */
  labelKey: string
}

// The data model only distinguishes resources by `category` (free-form string —
// currently 'guide' | 'report' in mock data) and by whether they're a hosted file
// (fileUrl) vs an external link (externalUrl). There's no literal PDF/video/dataset
// `type` field, so visual differentiation is built from those two signals instead.
const categoryConfig: Record<string, ResourceTypeVisual> = {
  guide: { icon: FileText, tileClass: 'bg-primary text-primary-foreground', labelKey: 'category.guide' },
  report: { icon: BarChart3, tileClass: 'bg-accent text-accent-foreground', labelKey: 'category.report' },
}

const linkVisual: ResourceTypeVisual = {
  icon: LinkIcon,
  tileClass: 'bg-accent text-accent-foreground',
  labelKey: 'category.link',
}

const defaultVisual: ResourceTypeVisual = {
  icon: FileText,
  tileClass: 'bg-primary text-primary-foreground',
  labelKey: 'category.other',
}

export function getResourceVisual(resource: Pick<Resource, 'category' | 'fileUrl' | 'externalUrl'>): ResourceTypeVisual {
  if (!resource.fileUrl && resource.externalUrl) return linkVisual
  if (resource.category && categoryConfig[resource.category]) return categoryConfig[resource.category]
  return defaultVisual
}
