import { useTranslation } from 'react-i18next'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { defaultRoleColor, roleColor } from '@/lib/badge-colors'
import { getInitials } from '@/lib/utils'

export function MyProfilePage() {
  const { t } = useTranslation(['admin', 'auth'])
  const { user, roles, isLoading } = useCurrentUser()

  if (isLoading) {
    return (
      <div className="max-w-xl">
        <div className="mb-6 flex items-center gap-4 rounded-lg border border-border bg-card p-4">
          <Skeleton className="size-12 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-52" />
          </div>
        </div>
        <FormSectionSkeleton fields={3} />
      </div>
    )
  }

  return (
    <div className="max-w-xl">
      <PageHeader eyebrow={t('myProfile.eyebrow')} title={t('myProfile.title')} />

      <div className="mb-6 flex items-center gap-4 rounded-lg border border-border bg-card p-4">
        <Avatar size="lg">
          {user?.image && <AvatarImage src={user.image} alt="" />}
          <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-heading text-lg text-foreground">{user?.name}</p>
          <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {roles.map((r) => (
              <Badge key={r.id} className={roleColor[r.name] ?? defaultRoleColor}>
                {r.name}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <FormSection title={t('myProfile.title')} description={t('myProfile.description')} accent>
        <div className="space-y-2">
          <Label htmlFor="profile-name">{t('myAccount.name', { ns: 'auth' })}</Label>
          <Input id="profile-name" value={user?.name ?? ''} readOnly />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-email">{t('myAccount.email', { ns: 'auth' })}</Label>
          <Input id="profile-email" value={user?.email ?? ''} readOnly />
        </div>
        <div className="space-y-2">
          <Label id="profile-role-label">{t('myAccount.role', { ns: 'auth' })}</Label>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="profile-role-label">
            {roles.map((r) => (
              <Badge key={r.id} className={roleColor[r.name] ?? defaultRoleColor}>
                {r.name}
              </Badge>
            ))}
          </div>
        </div>
      </FormSection>
    </div>
  )
}
