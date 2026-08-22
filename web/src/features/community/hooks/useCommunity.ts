import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'
import type { Comment, ContactMessage, ErrorReport, NewsletterSubscriber } from '@/types'

/* ---------------- comments ---------------- */

/** Approved comments on a published fact-check — the public thread. */
export function useFactCheckComments(factCheckId: string) {
  return useQuery({
    queryKey: ['comments', 'fact-check', factCheckId],
    queryFn: () => api.get<Comment[]>(`/comments/fact-check/${factCheckId}`),
    enabled: Boolean(factCheckId),
  })
}

export function usePostComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ factCheckId, body }: { factCheckId: string; body: string }) =>
      api.post<Comment>(`/comments/fact-check/${factCheckId}`, { body }),
    onSuccess: (_data, { factCheckId }) =>
      qc.invalidateQueries({ queryKey: ['comments', 'fact-check', factCheckId] }),
  })
}

/** Moderation queue. Comments are PENDING until approved, so this is the gate. */
export function useCommentModerationQueue(status?: Comment['status']) {
  return useQuery({
    queryKey: ['comments', 'moderation', status],
    queryFn: () =>
      api.get<Paginated<Comment>>(`/comments/moderation${toQueryString({ status, pageSize: 100 })}`),
  })
}

export function usePendingCommentCount() {
  return useQuery({
    queryKey: ['comments', 'pending-count'],
    queryFn: () => api.get<number>('/comments/moderation/pending-count'),
  })
}

export function useModerateComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Comment['status'] }) =>
      api.patch<Comment>(`/comments/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments'] }),
  })
}

export function useDeleteComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/comments/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments'] }),
  })
}

/* ---------------- error reports (corrections) ---------------- */

export function useErrorReports(status?: ErrorReport['status']) {
  return useQuery({
    queryKey: ['error-reports', status],
    queryFn: () =>
      api.get<Paginated<ErrorReport>>(`/error-reports${toQueryString({ status, pageSize: 100 })}`),
  })
}

/** Public: report an error in a fact-check. Works signed-out. */
export function useSubmitErrorReport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      factCheckId?: string
      reporterName?: string
      reporterEmail?: string
      message: string
    }) => api.post<ErrorReport>('/error-reports', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['error-reports'] }),
  })
}

export function useUpdateErrorReport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ErrorReport['status'] }) =>
      api.patch<ErrorReport>(`/error-reports/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['error-reports'] }),
  })
}

/* ---------------- contact ---------------- */

export function useContactMessages(status?: ContactMessage['status']) {
  return useQuery({
    queryKey: ['contact-messages', status],
    queryFn: () =>
      api.get<Paginated<ContactMessage>>(`/contact${toQueryString({ status, pageSize: 100 })}`),
  })
}

export function useSendContactMessage() {
  return useMutation({
    mutationFn: (data: {
      name: string
      email: string
      subject?: string
      message: string
      isJoinTeamRequest?: boolean
    }) => api.post<ContactMessage>('/contact', data),
  })
}

export function useUpdateContactMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContactMessage['status'] }) =>
      api.patch<ContactMessage>(`/contact/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contact-messages'] }),
  })
}

/* ---------------- newsletter ---------------- */

export function useNewsletterSubscribers(status?: NewsletterSubscriber['status']) {
  return useQuery({
    queryKey: ['newsletter-subscribers', status],
    queryFn: () =>
      api.get<Paginated<NewsletterSubscriber>>(
        `/newsletter/subscribers${toQueryString({ status, pageSize: 200 })}`,
      ),
  })
}

/**
 * Public signup. Always reports success, even for an address already on the
 * list — the API deliberately doesn't reveal membership, so don't build UI that
 * implies it distinguishes the two cases.
 */
export function useSubscribeToNewsletter() {
  return useMutation({
    mutationFn: (data: { email: string; source?: string }) =>
      api.post<{ ok: true }>('/newsletter/subscribe', data),
  })
}

export function useUnsubscribeFromNewsletter() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (email: string) => api.post<{ ok: true }>('/newsletter/unsubscribe', { email }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['newsletter-subscribers'] }),
  })
}
