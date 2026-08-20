import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { Download, Users } from 'lucide-react'
import { mockWorkshops } from '@/mocks'
import { PageHeader } from '@/components/composite/PageHeader'
import { StatCard } from '@/components/composite/StatCard'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { registrationStatusColor } from '@/lib/badge-colors'
import type { EventRegistration } from '@/types'

const MOCK_REGISTRANTS: EventRegistration[] = [
  { id: 'reg-1', eventId: 'ev-1', fullName: 'ليلى حسن', email: 'layla@example.com', answers: {}, status: 'REGISTERED', createdAt: '2026-08-01T00:00:00.000Z' },
  { id: 'reg-2', eventId: 'ev-1', fullName: 'عمر سعيد', email: 'omar@example.com', answers: {}, status: 'REGISTERED', createdAt: '2026-08-02T00:00:00.000Z' },
  { id: 'reg-3', eventId: 'ev-1', fullName: 'مايا كرم', email: 'maya@example.com', answers: {}, status: 'WAITLISTED', createdAt: '2026-08-03T00:00:00.000Z' },
]

export function WorkshopRegistrantsPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const { id } = useParams()
  const workshop = mockWorkshops.find((w) => w.id === id) ?? mockWorkshops[0]
  const waitlistedCount = MOCK_REGISTRANTS.filter((r) => r.status === 'WAITLISTED').length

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
        eyebrow={isAr ? workshop.titleAr : workshop.titleEn}
        title={t('registrants.title')}
        actions={
          <Button variant="outline" size="sm">
            <Download className="me-2 size-4" />
            {t('common.export')}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('registrants.total')} value={MOCK_REGISTRANTS.length} icon={Users} />
        <StatCard
          label={t('registrants.waitlisted')}
          value={waitlistedCount}
          tone={waitlistedCount > 0 ? 'attention' : 'neutral'}
        />
      </div>

      <DataTable
        caption={t('registrants.title')}
        columns={columns}
        data={MOCK_REGISTRANTS}
        keyExtractor={(r) => r.id}
        emptyState={<EmptyState icon={Users} title={t('registrants.empty')} />}
      />
    </div>
  )
}
