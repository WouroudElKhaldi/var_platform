import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'
import type { Submission, SubmissionNote, SubmissionPriority, SubmissionStatus } from '@/types'

export interface SubmissionFilters {
  status?: SubmissionStatus
  priority?: SubmissionPriority
  assigneeId?: string
  reportType?: string
  query?: string
  page?: number
  pageSize?: number
}

/**
 * The triage queue.
 *
 * Rows are scoped server-side: a holder of `view_reports_assigned` only ever
 * receives their own queue, so there is no client-side filtering to get wrong.
 */
export function useSubmissions(filters: SubmissionFilters = {}) {
  return useQuery({
    queryKey: ['submissions', filters],
    queryFn: async () => {
      const qs = toQueryString({
        status: filters.status,
        priority: filters.priority,
        assigneeId: filters.assigneeId,
        reportType: filters.reportType,
        q: filters.query,
        page: filters.page ?? 1,
        pageSize: filters.pageSize ?? 50,
      })
      const result = await api.get<Paginated<Submission>>(`/submissions${qs}`)
      return result.items
    },
  })
}

/**
 * One submission with its notes.
 *
 * The API returns notes nested on the record, so the old two-source shape is
 * kept here only so existing call sites don't have to change.
 */
export function useSubmission(id: string) {
  return useQuery({
    queryKey: ['submissions', id],
    queryFn: async () => {
      const submission = await api.get<Submission & { notes: SubmissionNote[] }>(`/submissions/${id}`)
      return { submission, notes: submission.notes ?? [] }
    },
    enabled: Boolean(id),
  })
}

/** Counts per status, for the dashboard's queue badges. */
export function useSubmissionCounts() {
  return useQuery({
    queryKey: ['submissions', 'counts'],
    queryFn: () => api.get<Record<string, number>>('/submissions/counts'),
  })
}

/** A public user's own reports — the "My Reports" page. */
export function useMySubmissions() {
  return useQuery({
    queryKey: ['submissions', 'mine'],
    queryFn: () => api.get<Submission[]>('/submissions/mine'),
  })
}

/** Public intake. Works signed-out; a signed-in caller is attributed automatically. */
export function useCreateSubmission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      reportType: string
      claimText?: string
      linkUrl?: string
      priority?: SubmissionPriority
    }) => api.post<Submission>('/submissions', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions'] }),
  })
}

export function useUpdateSubmission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Submission> }) =>
      api.patch<Submission>(`/submissions/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions'] }),
  })
}

export function useAssignSubmission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, assigneeId }: { id: string; assigneeId: string | null }) =>
      api.put<Submission>(`/submissions/${id}/assignee`, { assigneeId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions'] }),
  })
}

export function useAddSubmissionNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      api.post<SubmissionNote>(`/submissions/${id}/notes`, { body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions'] }),
  })
}

/**
 * Turns a triaged report into a draft fact-check.
 *
 * Invalidates fact-checks as well as submissions: this creates a record in both
 * collections, and leaving the fact-check list stale would make the new draft
 * appear missing until a manual refresh.
 */
export function useConvertSubmission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post<{ id: string }>(`/submissions/${id}/convert`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['submissions'] })
      qc.invalidateQueries({ queryKey: ['fact-checks'] })
    },
  })
}
