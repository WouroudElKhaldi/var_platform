import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from './api-client'

/**
 * The caller's access, as the browser sees it.
 *
 * Everything here is a *convenience*, never a control. The API enforces the same
 * rules server-side on every request — hiding a button the server would refuse
 * anyway is good UX, but a hidden button is not security, and nothing in this
 * file should ever be the only thing standing between a user and an action.
 */

export type AccessLevel = 'none' | 'view' | 'edit'

/** Mirrors the API's `/me` response. */
export interface CurrentAccess {
  id: string
  name: string
  email: string
  roles: { id: string; name: string }[]
  /** Flat permission keys: `area:<area>:<level>` and `action:<action>`. */
  permissions: string[]
}

export const areaKey = (area: string, level: 'view' | 'edit') => `area:${area}:${level}`
export const actionKey = (action: string) => `action:${action}`

/**
 * The signed-in user's grants.
 *
 * Kept slightly stale-tolerant: a permission change lands on the next refetch
 * rather than instantly, which is fine because the server is the real gate —
 * the UI catching up a moment later shows a button that simply 403s if pressed.
 */
export function useAccess() {
  const query = useQuery({
    queryKey: ['me', 'access'],
    queryFn: () => api.get<CurrentAccess>('/me'),
    staleTime: 60 * 1000,
    // A signed-out visitor gets a 401 here; retrying just delays the redirect.
    retry: false,
  })

  const held = useMemo(() => new Set(query.data?.permissions ?? []), [query.data])

  return useMemo(
    () => ({
      ...query,
      user: query.data,
      /** True when the user has at least `level` on `area`. */
      can: (area: string, level: 'view' | 'edit' = 'view') => held.has(areaKey(area, level)),
      /** 'none' | 'view' | 'edit' for one area. */
      levelFor: (area: string): AccessLevel =>
        held.has(areaKey(area, 'edit')) ? 'edit' : held.has(areaKey(area, 'view')) ? 'view' : 'none',
      /** True when the user holds a specific action, e.g. 'content.publish'. */
      hasAction: (action: string) => held.has(actionKey(action)),
    }),
    [query, held],
  )
}
