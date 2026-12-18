import { useTranslation } from 'react-i18next'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { useErrorReports } from '@/features/community/hooks/useCommunity'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { PageHeader } from '@/components/composite/PageHeader'
import { StatCard } from '@/components/composite/StatCard'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { StatCardRowSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { errorReportStatusColor } from '@/lib/badge-colors'
import type { ErrorReport } from '@/types'

const { useUpdate, useDelete } = createDevDataMutations<ErrorReport>('error-reports', 'error-reports')

export function ErrorReportsPage() {
  const { data: page, isPending } = useErrorReports()
  const reports = page?.items ?? []

  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const openCount = reports.filter((r) => r.status === 'NEW' || r.status === 'REVIEWED').length


  const updateReport = useUpdate()
  const deleteReport = useDelete()

  const columns: DataTableColumn<ErrorReport>[] = [
    { header: t('errorReports.columns.message'), accessor: (r) => <span className="line-clamp-1 max-w-sm">{r.message}</span> },
    {
      header: t('errorReports.columns.factCheck'),
      accessor: (r) => (r.factCheck ? (isAr ? r.factCheck.titleAr : r.factCheck.titleEn) : '—'),
    },
    { header: t('errorReports.columns.reporter'), accessor: (r) => r.reporterName ?? r.reporterEmail ?? '—' },
    {
      header: t('errorReports.columns.status'),
      accessor: (r) => <Badge className={errorReportStatusColor[r.status]}>{t(`errorReports.status.${r.status}`)}</Badge>,
    },
    {
      header: t('errorReports.columns.date'),
      accessor: (r) => new Date(r.createdAt).toLocaleDateString(isAr ? 'ar' : 'en', { month: 'short', day: 'numeric' }),
    },
    {
      header: t('common.actions'),
      accessor: (r) => (
        <div className="flex items-center gap-2">
          {r.status === 'NEW' && (
            <Button size="sm" variant="outline" onClick={() => updateReport.mutateAsync({ id: r.id, data: { status: 'REVIEWED' } })}>
              {t('errorReports.markReviewed')}
            </Button>
          )}
          {(r.status === 'NEW' || r.status === 'REVIEWED') && (
            <Button size="sm" variant="outline" onClick={() => updateReport.mutateAsync({ id: r.id, data: { status: 'RESOLVED' } })}>
              {t('errorReports.markResolved')}
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label={t('errorReports.remove')}>
                <Trash2 aria-hidden className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('errorReports.removeConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>{t('errorReports.removeConfirmDescription')}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('team.cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteReport.mutateAsync(r.id)}>{t('common.delete')}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={t('errorReports.title')} description={t('errorReports.description')} />

      {isPending ? (
        <StatCardRowSkeleton count={1} className="sm:grid-cols-2 lg:grid-cols-4" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t('errorReports.open')}
            value={openCount}
            icon={AlertTriangle}
            tone={openCount > 0 ? 'attention' : 'neutral'}
          />
        </div>
      )}

      <DataTable
        caption={t('errorReports.title')}
        columns={columns}
        data={reports}
        keyExtractor={(r) => r.id}
        emptyState={<EmptyState icon={AlertTriangle} title={t('errorReports.empty')} />}
        loading={isPending}
      />
    </div>
  )
}
