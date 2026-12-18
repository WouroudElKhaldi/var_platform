import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useStaffFactChecks } from '../hooks/useFactChecks'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

// Trainee drafts get feedback only — no publish action anywhere in this UI,
// not just disabled. Editor drafts get a real publish action. See
// docs/phases/phase-4-roles-permissions.md / phase-5-dashboard-core.md.
export function ReviewQueuePage() {
  // Server-side filter: the review queue is exactly the SUBMITTED_FOR_REVIEW set.
  const { data: page, isPending } = useStaffFactChecks({ status: 'SUBMITTED_FOR_REVIEW' })
  const pending = page?.items ?? []

  const { t, i18n } = useTranslation('dashboard')
  const navigate = useNavigate()
  const isAr = i18n.language === 'ar'



  return (
    <div className="space-y-8">
      <PageHeader title={t('reviewQueue.title')} description={t('reviewQueue.description')} />
      {isPending ? (
        <ul className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i}>
              <Card>
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4.5 w-1/2" />
                    <Skeleton className="h-3.5 w-1/4" />
                  </div>
                  <Skeleton className="h-9 w-20 shrink-0" />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      ) : pending.length === 0 ? (
        <EmptyState title={t('reviewQueue.empty')} />
      ) : (
        <ul className="space-y-3">
          {pending.map((fc) => (
            <li key={fc.id}>
              <Card>
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <p className="font-medium text-foreground">{isAr ? fc.titleAr : fc.titleEn}</p>
                    <p className="text-sm text-muted-foreground">{fc.author.name}</p>
                  </div>
                  <Button variant="outline" onClick={() => navigate(`/dashboard/fact-checks/${fc.id}`)}>
                    {t('reviewQueue.editor')}
                  </Button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
