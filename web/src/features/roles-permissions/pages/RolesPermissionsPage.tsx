import { Fragment, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Lock, ShieldAlert } from 'lucide-react'
import {
  usePermissionCatalogue,
  useRoles,
  useSetRolePermissions,
  type PermissionCatalogEntry,
  type RoleSummary,
} from '@/features/team/hooks/useTeam'
import { TableSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/composite/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { defaultRoleColor, roleColor } from '@/lib/badge-colors'
import { cn } from '@/lib/utils'

type Level = 'none' | 'view' | 'edit'

const GROUP_LABELS: Record<string, { ar: string; en: string }> = {
  overview: { ar: 'نظرة عامة', en: 'Overview' },
  editorial: { ar: 'التحرير', en: 'Editorial' },
  workshops: { ar: 'ورش العمل', en: 'Workshops' },
  taxonomy: { ar: 'التصنيفات', en: 'Taxonomy' },
  community: { ar: 'المجتمع', en: 'Community' },
  communications: { ar: 'المراسلات', en: 'Communications' },
  admin: { ar: 'الإدارة', en: 'Administration' },
}

/**
 * The permissions matrix.
 *
 * Two kinds of row, because they answer different questions:
 *
 * - **Areas** — "can this role open this screen, and change things on it?"
 *   A three-way choice (none / view / edit), so it's a select rather than two
 *   checkboxes that could contradict each other.
 * - **Actions** — "can this role publish / approve / assign / moderate?" These
 *   are the levers worth moving independently of who can edit what: an Editor
 *   can hold `edit` on fact-checks and still not be allowed to publish.
 *
 * Every change saves immediately and is recorded in the activity log. Built-in
 * roles can't be renamed or deleted, but everything on this screen is editable
 * for them — that's the whole point: a role is a name plus whatever is ticked
 * here, and no code anywhere branches on the name.
 */
export function RolesPermissionsPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'

  const { data: roles = [], isPending: rolesPending } = useRoles()
  const { data: catalogue = [], isPending: cataloguePending } = usePermissionCatalogue()
  const isPending = rolesPending || cataloguePending
  const setRolePermissions = useSetRolePermissions()

  // Group the catalogue the way the sidebar is ordered, so the matrix reads in
  // the same order as the thing it governs.
  const groups = useMemo(() => {
    const byGroup = new Map<string, { areas: PermissionCatalogEntry[]; actions: PermissionCatalogEntry[] }>()
    for (const entry of catalogue) {
      const key = entry.group ?? 'admin'
      if (!byGroup.has(key)) byGroup.set(key, { areas: [], actions: [] })
      const bucket = byGroup.get(key)!
      // Area rows arrive as a view/edit pair; only the 'view' row is listed,
      // since one select controls both levels.
      if (entry.kind === 'AREA') {
        if (entry.level === 'view') bucket.areas.push(entry)
      } else {
        bucket.actions.push(entry)
      }
    }
    return [...byGroup.entries()]
  }, [catalogue])

  const held = useMemo(
    () => new Map(roles.map((r) => [r.id, new Set(r.permissions)])),
    [roles],
  )

  function levelFor(role: RoleSummary, area: string): Level {
    const set = held.get(role.id)
    if (set?.has(`area:${area}:edit`)) return 'edit'
    if (set?.has(`area:${area}:view`)) return 'view'
    return 'none'
  }

  /**
   * Sends the role's whole new key set.
   *
   * `edit` is stored alongside `view` so every server-side check stays a single
   * lookup — a role that can change something must be able to open the screen
   * it changes it on.
   */
  function setAreaLevel(role: RoleSummary, area: string, level: Level) {
    const next = new Set(role.permissions)
    next.delete(`area:${area}:view`)
    next.delete(`area:${area}:edit`)
    if (level === 'view' || level === 'edit') next.add(`area:${area}:view`)
    if (level === 'edit') next.add(`area:${area}:edit`)
    return setRolePermissions.mutateAsync({ id: role.id, permissions: [...next] })
  }

  function toggleAction(role: RoleSummary, key: string) {
    const next = new Set(role.permissions)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return setRolePermissions.mutateAsync({ id: role.id, permissions: [...next] })
  }

  const label = (entry: PermissionCatalogEntry) =>
    (isAr ? entry.descriptionAr : entry.descriptionEn) ?? entry.key

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('rolesPermissions.eyebrow', 'Access control')}
        title={t('rolesPermissions.title')}
        description={t(
          'rolesPermissions.description',
          'Roles are names. What each one can do is entirely what you tick here.',
        )}
      />

      {isPending ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-24 rounded-full" />
            ))}
          </div>
          <TableSkeleton columns={6} rows={8} caption={t('rolesPermissions.title')} />
        </div>
      ) : (
        <>
      <div className="flex flex-wrap gap-2">
        {roles.map((role) => (
          <Badge key={role.id} variant="outline" className="gap-1.5">
            <span className={cn('rounded-sm px-1.5', roleColor[role.name] ?? defaultRoleColor)}>
              {role.name}
            </span>
            <span className="text-muted-foreground">{role.userCount}</span>
            {role.isSystemDefault && <Lock aria-hidden className="size-3 text-muted-foreground" />}
          </Badge>
        ))}
      </div>

      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Lock aria-hidden className="size-3.5" />
        {t(
          'rolesPermissions.builtInNote',
          'Built-in roles cannot be renamed or deleted, but their permissions are fully editable.',
        )}
      </p>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('rolesPermissions.title')}</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="sticky start-0 bg-card p-3 text-start font-medium text-muted-foreground">
                {t('rolesPermissions.permission', 'Permission')}
              </th>
              {roles.map((role) => (
                <th key={role.id} scope="col" className="p-3 text-center font-medium whitespace-nowrap">
                  <span className={cn('rounded-md px-2 py-1', roleColor[role.name] ?? defaultRoleColor)}>
                    {role.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(([groupKey, { areas, actions }]) => (
              <Fragment key={groupKey}>
                <tr className="bg-muted/40">
                  <th
                    scope="colgroup"
                    colSpan={roles.length + 1}
                    className="p-2 ps-3 text-start text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    {isAr ? GROUP_LABELS[groupKey]?.ar : GROUP_LABELS[groupKey]?.en}
                  </th>
                </tr>

                {areas.map((entry) => (
                  <tr key={entry.key} className="border-b border-border last:border-0">
                    <th scope="row" className="sticky start-0 bg-card p-3 text-start font-normal text-foreground">
                      {/* Trim the "View — " prefix: the select next to it already
                          says which level is set. */}
                      {label(entry).replace(/^(View|عرض)\s*—\s*/, '')}
                    </th>
                    {roles.map((role) => {
                      const current = levelFor(role, entry.area!)
                      return (
                        <td key={role.id} className={cn('p-2 text-center', current === 'edit' && 'bg-accent/10')}>
                          <Select
                            value={current}
                            onValueChange={(value) => setAreaLevel(role, entry.area!, value as Level)}
                          >
                            <SelectTrigger
                              className="mx-auto w-28"
                              aria-label={t('rolesPermissions.toggleCell', {
                                permission: label(entry),
                                role: role.name,
                              })}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">{t('rolesPermissions.levels.none', 'No access')}</SelectItem>
                              <SelectItem value="view">{t('rolesPermissions.levels.view', 'View')}</SelectItem>
                              <SelectItem value="edit">{t('rolesPermissions.levels.edit', 'Edit')}</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                      )
                    })}
                  </tr>
                ))}

                {actions.map((entry) => (
                  <tr key={entry.key} className="border-b border-border last:border-0">
                    <th scope="row" className="sticky start-0 bg-card p-3 text-start font-normal text-foreground">
                      <span className="flex items-center gap-1.5">
                        {entry.sensitive && (
                          <ShieldAlert
                            aria-label={t('rolesPermissions.sensitive', 'Consequential permission')}
                            className="size-3.5 shrink-0 text-highlight-text"
                          />
                        )}
                        {label(entry)}
                      </span>
                    </th>
                    {roles.map((role) => {
                      const granted = held.get(role.id)?.has(entry.key) ?? false
                      return (
                        <td key={role.id} className={cn('p-3 text-center', granted && 'bg-accent/10')}>
                          <Checkbox
                            checked={granted}
                            onCheckedChange={() => toggleAction(role, entry.key)}
                            aria-label={t('rolesPermissions.toggleCell', {
                              permission: label(entry),
                              role: role.name,
                            })}
                          />
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
        </>
      )}
    </div>
  )
}
