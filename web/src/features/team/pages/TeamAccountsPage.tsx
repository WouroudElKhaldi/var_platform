import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { UserPlus, Trash2 } from 'lucide-react'
import { mockTeamMembers, mockRoles } from '@/mocks'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import type { AppUser } from '@/types'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { defaultRoleColor, roleColor } from '@/lib/badge-colors'
import { getInitials } from '@/lib/utils'

type TeamMember = (typeof mockTeamMembers)[number]

const { useCreate, useUpdate, useDelete } = createDevDataMutations<TeamMember>('team-members', 'team-members')

export function TeamAccountsPage() {
  const { t } = useTranslation('admin')
  const [addOpen, setAddOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [roleName, setRoleName] = useState(mockRoles[0]?.name ?? '')

  const createMember = useCreate()
  const updateMember = useUpdate()
  const deleteMember = useDelete()

  function resetForm() {
    setName('')
    setEmail('')
    setRoleName(mockRoles[0]?.name ?? '')
  }

  function handleAdd() {
    const user: AppUser = {
      id: `user-${Date.now().toString(36)}`,
      name,
      email,
      image: null,
      localePreference: 'ar',
    }
    createMember.mutateAsync({ user, roleName }).then(() => {
      setAddOpen(false)
      resetForm()
    })
  }

  const columns: DataTableColumn<TeamMember>[] = [
    {
      header: t('team.columns.name'),
      accessor: (m) => (
        <div className="flex items-center gap-2.5">
          <Avatar size="sm">
            <AvatarFallback>{getInitials(m.user.name)}</AvatarFallback>
          </Avatar>
          <span className="text-foreground">{m.user.name}</span>
        </div>
      ),
    },
    { header: t('team.columns.email'), accessor: (m) => m.user.email },
    {
      header: t('team.columns.role'),
      accessor: (m) => (
        <Select value={m.roleName} onValueChange={(value) => updateMember.mutateAsync({ id: m.id, data: { roleName: value } })}>
          <SelectTrigger className="w-40" aria-label={t('team.columns.role')}>
            <SelectValue>
              <Badge className={roleColor[m.roleName] ?? defaultRoleColor}>{m.roleName}</Badge>
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {mockRoles.map((r) => (
              <SelectItem key={r.id} value={r.name}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      header: t('common.actions'),
      accessor: (m) => (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={t('team.remove', { name: m.user.name })}>
              <Trash2 aria-hidden className="size-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('team.removeConfirmTitle')}</AlertDialogTitle>
              <AlertDialogDescription>{t('team.removeConfirmDescription', { name: m.user.name })}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('team.cancel')}</AlertDialogCancel>
              <AlertDialogAction onClick={() => deleteMember.mutateAsync(m.id)}>{t('common.delete')}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('team.title')}
        actions={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <UserPlus aria-hidden className="me-2 size-4" />
                {t('team.invite')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('team.addTitle')}</DialogTitle>
                <DialogDescription>{t('team.addDescription')}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="team-add-name">{t('team.columns.name')}</Label>
                  <Input id="team-add-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="team-add-email">{t('team.columns.email')}</Label>
                  <Input id="team-add-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="team-add-role">{t('team.columns.role')}</Label>
                  <Select value={roleName} onValueChange={setRoleName}>
                    <SelectTrigger id="team-add-role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {mockRoles.map((r) => (
                        <SelectItem key={r.id} value={r.name}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAdd} disabled={!name || !email || createMember.isPending}>
                  {t('team.invite')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <DataTable caption={t('team.title')} columns={columns} data={mockTeamMembers} keyExtractor={(m) => m.user.id} />
    </div>
  )
}
