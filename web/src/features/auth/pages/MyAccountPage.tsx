import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { signOut } from '@/lib/auth-client'
import { PageHeader } from '@/components/composite/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'

export function MyAccountPage() {
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const { user, roles, isLoading } = useCurrentUser()

  async function handleSignOut() {
    await signOut()
    navigate('/', { replace: true })
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl space-y-6 px-4 py-8">
        <Skeleton className="h-7 w-40" />
        <FormSectionSkeleton fields={4} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <PageHeader title={t('myAccount.title')} />
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="space-y-2">
            <Label>{t('myAccount.name')}</Label>
            <Input value={user?.name ?? ''} readOnly />
          </div>
          <div className="space-y-2">
            <Label>{t('myAccount.email')}</Label>
            <Input value={user?.email ?? ''} readOnly />
          </div>
          <div className="space-y-2">
            <Label>{t('myAccount.role')}</Label>
            <p className="text-sm text-muted-foreground">
              {roles.length > 0 ? roles.map((r) => r.name).join(', ') : t('myAccount.noRole')}
            </p>
          </div>
          <div className="flex items-center justify-between pt-2">
            <Label htmlFor="newsletter" className="font-normal">
              {t('myAccount.newsletter')}
            </Label>
            <Switch id="newsletter" />
          </div>
          <div className="flex items-center justify-between pt-4">
            <Button variant="outline" onClick={handleSignOut}>
              {t('myAccount.logout')}
            </Button>
            <Button>{t('myAccount.save')}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
