import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString, type Paginated } from '@/lib/api-client'

/** A staff member as the public About page sees them — no email, no internal ids. */
export interface PublicTeamMember {
  id: string
  name: string
  image: string | null
  roles: string[]
}

/** The full account record, admin-only. */
export interface TeamAccount {
  id: string
  name: string
  email: string
  image: string | null
  localePreference: string | null
  roles: { id: string; name: string }[]
}

export interface RoleSummary {
  id: string
  name: string
  descriptionAr: string | null
  descriptionEn: string | null
  isSystemDefault: boolean
  permissions: string[]
  userCount: number
}

/**
 * Public team list for the About page.
 *
 * Returns only users who hold a role, and only presentational fields — never
 * the full account list, which would expose every registered public user's
 * email address.
 */
export function usePublicTeam() {
  return useQuery({
    queryKey: ['team', 'public'],
    queryFn: () => api.get<PublicTeamMember[]>('/users/team'),
    staleTime: 5 * 60 * 1000,
  })
}

/** All accounts. Requires `manage_users_roles`. */
export function useTeamAccounts(search?: string) {
  return useQuery({
    queryKey: ['users', search],
    queryFn: () => api.get<Paginated<TeamAccount>>(`/users${toQueryString({ search, pageSize: 100 })}`),
  })
}

export function useRoles() {
  return useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get<RoleSummary[]>('/roles'),
  })
}

/** One row of the access catalogue, as the permissions matrix renders it. */
export interface PermissionCatalogEntry {
  id: string
  key: string
  descriptionAr: string | null
  descriptionEn: string | null
  /** AREA rows gate a dashboard section at view/edit; ACTION rows gate one operation. */
  kind: 'AREA' | 'ACTION'
  area: string | null
  level: 'view' | 'edit' | null
  group: string | null
  sensitive: boolean
  sortOrder: number
}

/**
 * The permission catalogue.
 *
 * Read-only by design: these keys are what the server's guards actually check,
 * so an admin inventing one through the UI would create a permission that reads
 * as grantable and means nothing. Cached hard — it only changes on deploy.
 */
export function usePermissionCatalogue() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: () => api.get<PermissionCatalogEntry[]>('/permissions'),
    staleTime: 10 * 60 * 1000,
  })
}

/**
 * Replaces a user's roles.
 *
 * Note what this does *not* do: it never revisits content the user already
 * authored. A fact-check written under a training role stays unpublishable
 * after promotion — that flag was snapshotted onto the record at creation.
 */
export function useAssignRoles() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, roleIds }: { userId: string; roleIds: string[] }) =>
      api.put<TeamAccount>(`/users/${userId}/roles`, { roleIds }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['roles'] })
      qc.invalidateQueries({ queryKey: ['team'] })
    },
  })
}

export function useCreateRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; descriptionAr?: string; descriptionEn?: string; permissions?: string[] }) =>
      api.post<RoleSummary>('/roles', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  })
}

export function useUpdateRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; descriptionAr?: string; descriptionEn?: string } }) =>
      api.patch<RoleSummary>(`/roles/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  })
}

/** Replaces a role's permission set. The API records a before/after audit entry. */
export function useSetRolePermissions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, permissions }: { id: string; permissions: string[] }) =>
      api.put<RoleSummary>(`/roles/${id}/permissions`, { permissions }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  })
}

export function useDeleteRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/roles/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  })
}
