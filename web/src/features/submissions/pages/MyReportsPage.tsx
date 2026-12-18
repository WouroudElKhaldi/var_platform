import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSubmissions } from '../hooks/useSubmissions'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { ListRowsSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { SubmissionReportType } from '@/types'

const TYPES: SubmissionReportType[] = ['CLAIM', 'LINK', 'PHOTO', 'VIDEO', 'AI_IMAGE']

export function MyReportsPage() {
  const { t } = useTranslation('submissions')
  const { data: submissions, isPending } = useSubmissions()
  const [filter, setFilter] = useState<SubmissionReportType | 'ALL'>('ALL')

  const filtered = submissions?.filter((s) => filter === 'ALL' || s.reportType === filter) ?? []

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title={t('myReports.title')} description={t('myReports.description')} />

      <div className="mb-6 flex flex-wrap gap-2">
        <Button size="sm" variant={filter === 'ALL' ? 'default' : 'outline'} onClick={() => setFilter('ALL')}>
          {t('myReports.all')}
        </Button>
        {TYPES.map((type) => (
          <Button key={type} size="sm" variant={filter === type ? 'default' : 'outline'} onClick={() => setFilter(type)}>
            {t(`reportType.${type}`)}
          </Button>
        ))}
      </div>

      {isPending ? (
        <ListRowsSkeleton count={5} />
      ) : filtered.length === 0 ? (
        <EmptyState title={t('myReports.empty')} />
      ) : (
        <ul className="space-y-3">
          {filtered.map((s) => (
            <li key={s.id} className="rounded-lg border border-border p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <Badge variant="outline">{t(`reportType.${s.reportType}`)}</Badge>
                <Badge>{t(`status.${s.status}`)}</Badge>
              </div>
              <p className="text-sm text-foreground">{s.claimText ?? s.linkUrl}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(s.createdAt).toLocaleDateString()}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
