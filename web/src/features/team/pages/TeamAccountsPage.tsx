import { useTranslation } from 'react-i18next'
import { Users } from 'lucide-react'
import { useAssignRoles, useRoles, useTeamAccounts, type TeamAccount } from '../hooks/useTeam'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { defaultRoleColor, roleColor } from '@/lib/badge-colors'
import { getInitials } from '@/lib/utils'

/**
 * Team accounts and their role assignments.
 *
 * Note what this screen no longer does: invite or delete accounts.
 *
 * Better Auth owns signup, and the previous version faked an invite by creating
 * a `team-members` record with a hand-made user id — producing an entry with no
 * credentials behind it that could never actually sign in. Deleting was the same
 * illusion in reverse. Staff are onboarded by signing up and then being granted
 * a role here, which is the only flow that produces a working account.
 *
 * Building a real invite flow needs the Email module (out of current scope).
 */
export function TeamAccountsPage() {
  const { t } = useTranslation('admin')

  const { data: page, isPending } = useTeamAccounts()
  const { data: roles = [] } = useRoles()
  const assignRoles = useAssignRoles()

  const accounts = page?.items ?? []

  /**
   * The API models roles as a set, and a user may hold several. This screen
   * edits the primary one, so assigning replaces the whole set — matching what
   * the single-select control actually communicates.
   */
  function handleRoleChange(account: TeamAccount, roleName: string) {
    const role = roles.find((r) => r.name === roleName)
    if (!role) return
    return assignRoles.mutateAsync({ userId: account.id, roleIds: [role.id] })
  }

  const columns: DataTableColumn<TeamAccount>[] = [
    {
      header: t('team.columns.name'),
      accessor: (m) => (
        <span className="flex items-center gap-2">
          <Avatar className="size-7">
            {m.image && <AvatarImage src={m.image} alt="" />}
            <AvatarFallback>{getInitials(m.name)}</AvatarFallback>
          </Avatar>
          <span className="text-foreground">{m.name}</span>
        </span>
      ),
    },
    { header: t('team.columns.email'), accessor: (m) => m.email },
    {
      header: t('team.columns.role'),
      accessor: (m) => {
        const current = m.roles[0]?.name ?? ''
        return (
          <Select value={current} onValueChange={(value) => handleRoleChange(m, value)}>
            <SelectTrigger className="w-44" aria-label={t('team.columns.role')}>
              <SelectValue placeholder="—">
                {current ? (
                  <Badge className={roleColor[current] ?? defaultRoleColor}>{current}</Badge>
                ) : (
                  '—'
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {roles.map((r) => (
                <SelectItem key={r.id} value={r.name}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      },
    },
  ]

  return (
    <div>
      <PageHeader title={t('team.title')} description={t('team.description', '')} />
      <DataTable
        caption={t('team.title')}
        columns={columns}
        data={accounts}
        keyExtractor={(m) => m.id}
        loading={isPending}
        emptyState={<EmptyState icon={Users} title={t('team.empty', 'No accounts yet')} />}
      />
    </div>
  )
}
