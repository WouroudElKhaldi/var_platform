import { useQuery } from '@tanstack/react-query'
import { mockWorkshops, getWorkshopBySlug } from '@/mocks'

export function useWorkshops() {
  return useQuery({
    queryKey: ['workshops'],
    queryFn: async () => mockWorkshops,
  })
}

export function useWorkshop(slug: string) {
  return useQuery({
    queryKey: ['workshops', slug],
    queryFn: async () => getWorkshopBySlug(slug),
  })
}

export function workshopStatus(w: { registrationOpen: boolean; capacity: number | null; registeredCount: number }) {
  if (!w.registrationOpen) return 'closed'
  if (w.capacity !== null && w.registeredCount >= w.capacity) return 'full'
  return 'open'
}
