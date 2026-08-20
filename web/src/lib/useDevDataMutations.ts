import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createDevItem, updateDevItem, deleteDevItem, reorderDevItems } from './dev-data-client'

// Generic create/update/delete/reorder mutations for one collection, backed
// by the dev-only file-write API (see dev-data-client.ts). `queryKeyPrefix`
// should match the first element of the queryKey array the collection's
// read hooks use (e.g. useFactChecks uses ['fact-checks', ...] — pass
// 'fact-checks') so a successful mutation invalidates every view of it
// (listing, detail, counts, etc.) in one call.
//
// Known tradeoff, not a bug: invalidation triggers a refetch of the existing
// queryFn, which reads the same static mocks/*.ts import the rest of the
// app uses — that import is only current once Vite's HMR has picked up the
// just-written JSON file. HMR normally lands well within a single fetch
// round-trip, so this is reliable in practice; a full page reload always
// shows correct data regardless, since the file itself is written
// synchronously before the API responds.
export function createDevDataMutations<T extends { id: string }>(collection: string, queryKeyPrefix: string) {
  function useCreate() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: (data: Partial<T>) => createDevItem<T>(collection, data),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  function useUpdate() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: ({ id, data }: { id: string; data: Partial<T> }) => updateDevItem<T>(collection, id, data),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  function useDelete() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: (id: string) => deleteDevItem(collection, id),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  function useReorder() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: (orderedIds: string[]) => reorderDevItems<T>(collection, orderedIds),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKeyPrefix] }),
    })
  }

  return { useCreate, useUpdate, useDelete, useReorder }
}
