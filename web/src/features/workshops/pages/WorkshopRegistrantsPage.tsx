import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { Download, Users } from 'lucide-react'
import { useStaffWorkshop, useWorkshopRegistrations } from '../hooks/useWorkshops'
import { PageHeader } from '@/components/composite/PageHeader'
import { StatCard } from '@/components/composite/StatCard'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { registrationStatusColor } from '@/lib/badge-colors'
import type { EventRegistration } from '@/types'


export function WorkshopRegistrantsPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const { id } = useParams()
  const { data: workshop } = useStaffWorkshop(id ?? '')
  const { data: page } = useWorkshopRegistrations(id ?? '')
  const registrants = (page?.items ?? []) as EventRegistration[]
  const waitlistedCount = registrants.filter((r) => r.status === 'WAITLISTED').length

  const columns: DataTableColumn<EventRegistration>[] = [
    { header: t('registrants.columns.name'), accessor: (r) => r.fullName },
    { header: t('registrants.columns.email'), accessor: (r) => r.email },
    {
      header: t('registrants.columns.status'),
      accessor: (r) => <Badge className={registrationStatusColor[r.status]}>{t(`registrants.status.${r.status}`)}</Badge>,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={workshop ? (isAr ? workshop.titleAr : workshop.titleEn) : undefined}
        title={t('registrants.title')}
        actions={
          <Button variant="outline" size="sm">
            <Download className="me-2 size-4" />
            {t('common.export')}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('registrants.total')} value={registrants.length} icon={Users} />
        <StatCard
          label={t('registrants.waitlisted')}
          value={waitlistedCount}
          tone={waitlistedCount > 0 ? 'attention' : 'neutral'}
        />
      </div>

      <DataTable
        caption={t('registrants.title')}
        columns={columns}
        data={registrants}
        keyExtractor={(r) => r.id}
        emptyState={<EmptyState icon={Users} title={t('registrants.empty')} />}
      />
    </div>
  )
}
