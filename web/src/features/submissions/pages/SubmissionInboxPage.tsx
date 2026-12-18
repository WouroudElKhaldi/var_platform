import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useSubmissions } from '../hooks/useSubmissions'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Badge } from '@/components/ui/badge'
import { submissionPriorityColor, submissionStatusColor } from '@/lib/badge-colors'
import type { Submission } from '@/types'

export function SubmissionInboxPage() {
  const { t } = useTranslation('dashboard')
  const navigate = useNavigate()
  const { data: submissions, isPending } = useSubmissions()

  const columns: DataTableColumn<Submission>[] = [
    {
      header: t('submissionInbox.columns.claim'),
      accessor: (s) => <span className="line-clamp-1 max-w-xs">{s.claimText ?? s.linkUrl}</span>,
    },
    { header: t('submissionInbox.columns.type'), accessor: (s) => <Badge variant="outline">{s.reportType}</Badge> },
    {
      header: t('submissionInbox.columns.status'),
      accessor: (s) => (
        <Badge className={submissionStatusColor[s.status]}>{t(`submissionStatus.${s.status}`)}</Badge>
      ),
    },
    {
      header: t('submissionInbox.columns.priority'),
      accessor: (s) => (
        <Badge className={submissionPriorityColor[s.priority]}>{t(`submissionPriority.${s.priority}`)}</Badge>
      ),
    },
    {
      header: t('submissionInbox.columns.assignee'),
      accessor: (s) => s.assignee?.name ?? <span className="text-muted-foreground">{t('submissionInbox.unassigned')}</span>,
    },
    {
      header: t('submissionInbox.columns.source'),
      accessor: (s) => (s.submitter ? t('submissionInbox.sourcePublic') : t('submissionInbox.sourceStaff')),
    },
  ]

  return (
    <div>
      <PageHeader title={t('submissionInbox.title')} description={t('submissionInbox.description')} />
      <DataTable
        caption={t('submissionInbox.title')}
        columns={columns}
        data={submissions ?? []}
        keyExtractor={(s) => s.id}
        onRowClick={(s) => navigate(`/dashboard/submissions/${s.id}`)}
        emptyState={<EmptyState title={t('submissionInbox.empty')} />}
        loading={isPending}
      />
    </div>
  )
}
