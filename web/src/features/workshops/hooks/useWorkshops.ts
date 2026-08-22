import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'
import type { WorkshopEvent } from '@/types'

export function useWorkshops(filters: { upcoming?: boolean; format?: string } = {}) {
  return useQuery({
    queryKey: ['workshops', filters],
    queryFn: async () => {
      const qs = toQueryString({ upcoming: filters.upcoming, format: filters.format, pageSize: 60 })
      const result = await api.get<Paginated<WorkshopEvent>>(`/workshops${qs}`)
      return result.items
    },
  })
}

export function useWorkshop(slug: string) {
  return useQuery({
    queryKey: ['workshops', slug],
    queryFn: () => api.get<WorkshopEvent>(`/workshops/slug/${slug}`),
    enabled: Boolean(slug),
  })
}

/**
 * Public registration.
 *
 * The response carries the private join link only when a place was actually
 * confirmed — a waitlisted registrant gets null, because they don't have a seat
 * yet. Never read the link off the workshop record itself; the public endpoints
 * strip it.
 */
export function useRegisterForWorkshop() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      slug,
      fullName,
      email,
      answers,
    }: {
      slug: string
      fullName: string
      email: string
      answers: Record<string, unknown>
    }) =>
      api.post<{ id: string; status: string; onlineLink: string | null }>(
        `/workshops/slug/${slug}/register`,
        { fullName, email, answers },
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workshops'] }),
  })
}

/* ---------------- dashboard ---------------- */

export function useStaffWorkshop(id: string) {
  return useQuery({
    queryKey: ['workshops', 'manage', id],
    queryFn: () => api.get<WorkshopEvent>(`/workshops/manage/${id}`),
    enabled: Boolean(id),
  })
}

export function useWorkshopRegistrations(eventId: string, status?: string) {
  return useQuery({
    queryKey: ['workshops', eventId, 'registrations', status],
    queryFn: () =>
      api.get<Paginated<unknown>>(
        `/workshops/${eventId}/registrations${toQueryString({ status, pageSize: 100 })}`,
      ),
    enabled: Boolean(eventId),
  })
}

export function useCreateWorkshop() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<WorkshopEvent>) => api.post<WorkshopEvent>('/workshops', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workshops'] }),
  })
}

export function useUpdateWorkshop() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<WorkshopEvent> }) =>
      api.patch<WorkshopEvent>(`/workshops/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workshops'] }),
  })
}

/** Replaces the registration form. Rejected once anyone has registered. */
export function useSetWorkshopFormFields() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: unknown[] }) =>
      api.put<WorkshopEvent>(`/workshops/${id}/form-fields`, { fields }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workshops'] }),
  })
}

export function useUpdateRegistration() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ registrationId, status }: { registrationId: string; status: string }) =>
      api.patch(`/workshops/registrations/${registrationId}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workshops'] }),
  })
}

export function workshopStatus(w: { registrationOpen: boolean; capacity: number | null; registeredCount: number }) {
  if (!w.registrationOpen) return 'closed'
  if (w.capacity !== null && w.registeredCount >= w.capacity) return 'full'
  return 'open'
}
