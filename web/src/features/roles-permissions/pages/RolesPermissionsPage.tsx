import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { mockRoles } from '@/mocks'
import { PageHeader } from '@/components/composite/PageHeader'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { defaultRoleColor, roleColor } from '@/lib/badge-colors'
import { cn } from '@/lib/utils'
import type { PermissionKey } from '@/types'

const PERMISSION_GROUPS: { titleAr: string; titleEn: string; keys: PermissionKey[] }[] = [
  { titleAr: 'البلاغات', titleEn: 'Reports', keys: ['view_reports_all', 'view_reports_assigned', 'assign_reports'] },
  { titleAr: 'المحتوى', titleEn: 'Content', keys: ['create_draft', 'edit_own_draft', 'edit_others_draft', 'review_content', 'publish_content'] },
  { titleAr: 'التعليقات', titleEn: 'Comments', keys: ['moderate_comments'] },
  { titleAr: 'التصنيفات', titleEn: 'Taxonomy', keys: ['manage_taxonomy'] },
  { titleAr: 'الأشخاص', titleEn: 'People', keys: ['manage_users_roles'] },
  { titleAr: 'المراسلات', titleEn: 'Communications', keys: ['manage_email'] },
]

// Human-readable labels for the raw permission keys — the matrix cells
// below used to print `view_reports_all` verbatim, which is neither
// legible nor bilingual. Keyed the same way PERMISSION_GROUPS already is.
const PERMISSION_LABELS: Record<PermissionKey, { labelAr: string; labelEn: string }> = {
  view_reports_all: { labelAr: 'عرض كل البلاغات', labelEn: 'View all reports' },
  view_reports_assigned: { labelAr: 'عرض البلاغات المسندة', labelEn: 'View assigned reports' },
  assign_reports: { labelAr: 'إسناد البلاغات', labelEn: 'Assign reports' },
  create_draft: { labelAr: 'إنشاء مسودة', labelEn: 'Create draft' },
  edit_own_draft: { labelAr: 'تعديل المسودات الخاصة', labelEn: 'Edit own draft' },
  edit_others_draft: { labelAr: 'تعديل مسودات الآخرين', labelEn: 'Edit others’ drafts' },
  review_content: { labelAr: 'مراجعة المحتوى', labelEn: 'Review content' },
  publish_content: { labelAr: 'نشر المحتوى', labelEn: 'Publish content' },
  moderate_comments: { labelAr: 'إدارة التعليقات', labelEn: 'Moderate comments' },
  manage_taxonomy: { labelAr: 'إدارة التصنيفات', labelEn: 'Manage taxonomy' },
  manage_users_roles: { labelAr: 'إدارة المستخدمين والأدوار', labelEn: 'Manage users and roles' },
  manage_email: { labelAr: 'إدارة البريد الإلكتروني', labelEn: 'Manage email' },
  manage_settings: { labelAr: 'إدارة الإعدادات', labelEn: 'Manage settings' },
}

// Mirrors api/prisma/seed.ts's default role_permissions — this page is UI
// only (no server call to persist changes), matching the plan's "mocked
// content, real auth" split.
const DEFAULT_MATRIX: Record<string, PermissionKey[]> = {
  'r-trainee': ['view_reports_assigned', 'create_draft', 'edit_own_draft'],
  'r-editor': ['view_reports_all', 'create_draft', 'edit_own_draft'],
  'r-supervisor': ['view_reports_all', 'assign_reports', 'review_content', 'publish_content', 'moderate_comments'],
  'r-admin': PERMISSION_GROUPS.flatMap((g) => g.keys),
}

export function RolesPermissionsPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const [matrix, setMatrix] = useState(DEFAULT_MATRIX)

  function toggle(roleId: string, key: PermissionKey) {
    setMatrix((prev) => {
      const current = new Set(prev[roleId] ?? [])
      if (current.has(key)) current.delete(key)
      else current.add(key)
      return { ...prev, [roleId]: Array.from(current) }
    })
  }

  return (
    <div>
      <PageHeader
        title={t('rolesPermissions.title')}
        actions={
          <Button size="sm">
            <Plus aria-hidden className="me-2 size-4" />
            {t('rolesPermissions.createRole')}
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {mockRoles.map((role) => (
          <Badge key={role.id} variant="outline">
            {role.name}
            {role.isSystemDefault && <span className="ms-1 text-muted-foreground">({t('rolesPermissions.systemDefault')})</span>}
          </Badge>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('rolesPermissions.title')}</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="p-3 text-start font-medium text-muted-foreground">
                {t('common.name')}
              </th>
              {mockRoles.map((role) => (
                <th key={role.id} scope="col" className="p-3 text-center font-medium">
                  <span className={cn('rounded-md px-2 py-1', roleColor[role.name] ?? defaultRoleColor)}>
                    {role.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_GROUPS.map((group) => (
              <Fragment key={group.titleEn}>
                <tr className="bg-muted/40">
                  <th
                    scope="colgroup"
                    colSpan={mockRoles.length + 1}
                    className="p-2 ps-3 text-start text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    {isAr ? group.titleAr : group.titleEn}
                  </th>
                </tr>
                {group.keys.map((key) => {
                  const permissionLabel = isAr ? PERMISSION_LABELS[key].labelAr : PERMISSION_LABELS[key].labelEn
                  return (
                    <tr key={key} className="border-b border-border last:border-0">
                      <th scope="row" className="p-3 text-start font-normal text-foreground">
                        {permissionLabel}
                      </th>
                      {mockRoles.map((role) => {
                        const granted = matrix[role.id]?.includes(key) ?? false
                        return (
                          <td key={role.id} className={cn('p-3 text-center', granted && 'bg-accent/10')}>
                            <Checkbox
                              checked={granted}
                              onCheckedChange={() => toggle(role.id, key)}
                              aria-label={t('rolesPermissions.toggleCell', { permission: permissionLabel, role: role.name })}
                            />
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
