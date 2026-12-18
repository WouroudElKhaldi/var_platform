import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useStaffFactChecks } from '../hooks/useFactChecks'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { VerdictBadge } from '@/components/composite/VerdictBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import type { FactCheck } from '@/types'

export function AllFactChecksPage() {
  const { t, i18n } = useTranslation('dashboard')
  const navigate = useNavigate()
  const isAr = i18n.language === 'ar'

  // Every status, scoped server-side — a holder of `view_reports_assigned` gets
  // only their own work back, so there is no client-side filtering to get wrong.
  const { data: page, isPending } = useStaffFactChecks()
  const factChecks = page?.items ?? []

  const columns: DataTableColumn<FactCheck>[] = [
    {
      header: t('allFactChecks.columns.title'),
      accessor: (fc) => <span className="line-clamp-1 max-w-sm">{isAr ? fc.titleAr : fc.titleEn}</span>,
    },
    { header: t('allFactChecks.columns.status'), accessor: (fc) => <Badge>{t(`contentStatus.${fc.status}`)}</Badge> },
    { header: t('allFactChecks.columns.author'), accessor: (fc) => fc.author.name },
    { header: t('allFactChecks.columns.verdict'), accessor: (fc) => (fc.verdict ? <VerdictBadge verdict={fc.verdict} /> : '—') },
    { header: t('allFactChecks.columns.views'), accessor: (fc) => fc.viewCount.toLocaleString() },
  ]

  return (
    <div>
      <PageHeader
        title={t('allFactChecks.title')}
        actions={
          <Button onClick={() => navigate('/dashboard/fact-checks/new')}>
            <Plus aria-hidden className="me-2 size-4" />
            {t('allFactChecks.new')}
          </Button>
        }
      />
      <DataTable
        caption={t('allFactChecks.title')}
        columns={columns}
        data={factChecks}
        keyExtractor={(fc) => fc.id}
        onRowClick={(fc) => navigate(`/dashboard/fact-checks/${fc.id}`)}
        loading={isPending}
      />
    </div>
  )
}
