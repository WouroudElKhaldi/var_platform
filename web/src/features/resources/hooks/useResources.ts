import { useQuery } from '@tanstack/react-query'
import { mockResources } from '@/mocks'

export function useResources() {
  return useQuery({
    queryKey: ['resources'],
    queryFn: async () => mockResources,
  })
}

export function useResource(id: string) {
  return useQuery({
    queryKey: ['resources', id],
    queryFn: async () => mockResources.find((r) => r.id === id),
  })
}
