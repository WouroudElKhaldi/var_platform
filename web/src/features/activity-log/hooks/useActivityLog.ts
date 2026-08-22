import { useQuery } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'
import type { ActivityLogCategory, ActivityLogEntry } from '@/types'

export interface ActivityLogFilters {
  category?: ActivityLogCategory
  actorUserId?: string
  entityType?: string
  entityId?: string
  /** ISO dates. `to` is treated as inclusive of the whole day server-side. */
  from?: string
  to?: string
  query?: string
  page?: number
  pageSize?: number
}

/**
 * System activity log.
 *
 * Filtering happens server-side — the log grows without bound, so pulling it
 * all down to filter in the browser stops working fairly quickly.
 */
export function useActivityLog(filters: ActivityLogFilters = {}) {
  return useQuery({
    queryKey: ['activity-log', filters],
    queryFn: () =>
      api.get<Paginated<ActivityLogEntry>>(
        `/activity-log${toQueryString({
          category: filters.category,
          actorUserId: filters.actorUserId,
          entityType: filters.entityType,
          entityId: filters.entityId,
          from: filters.from,
          to: filters.to,
          q: filters.query,
          page: filters.page ?? 1,
          pageSize: filters.pageSize ?? 50,
        })}`,
      ),
  })
}

/** Entry counts per category, for the filter sidebar. */
export function useActivityLogCategories() {
  return useQuery({
    queryKey: ['activity-log', 'categories'],
    queryFn: () => api.get<{ category: ActivityLogCategory; count: number }[]>('/activity-log/categories'),
  })
}
