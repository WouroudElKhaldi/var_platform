import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LucideIcon } from 'lucide-react'
import { Inbox, FileText, MessageSquare, UserCog, Mail, CalendarCheck, Settings, LogIn, History } from 'lucide-react'
import { useActivityLog } from '../hooks/useActivityLog'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { ListRowsSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ActivityLogEntry, ActivityLogCategory } from '@/types'

const CATEGORIES: ActivityLogCategory[] = [
  'SUBMISSIONS',
  'CONTENT',
  'COMMENTS',
  'USERS_ROLES',
  'COMMUNICATIONS',
  'REGISTRATIONS',
  'SETTINGS_BRANDING',
  'AUTHENTICATION',
]

// One icon + color per category so the feed reads at a glance without
// leaning on color alone (icon shape carries the distinction too). Colors
// draw from the chart token set rather than inventing new ones; several
// categories share a hue and lean on the icon to stay distinguishable,
// same trade-off RolesPermissionsPage makes with only 4 role colors.
const CATEGORY_META: Record<ActivityLogCategory, { icon: LucideIcon; className: string }> = {
  SUBMISSIONS: { icon: Inbox, className: 'bg-chart-1/10 text-chart-1' },
  CONTENT: { icon: FileText, className: 'bg-chart-5/10 text-chart-5' },
  COMMENTS: { icon: MessageSquare, className: 'bg-chart-2/10 text-chart-2' },
  USERS_ROLES: { icon: UserCog, className: 'bg-chart-4/10 text-chart-4' },
  COMMUNICATIONS: { icon: Mail, className: 'bg-chart-5/10 text-chart-5' },
  REGISTRATIONS: { icon: CalendarCheck, className: 'bg-chart-2/10 text-chart-2' },
  SETTINGS_BRANDING: { icon: Settings, className: 'bg-chart-4/10 text-chart-4' },
  AUTHENTICATION: { icon: LogIn, className: 'bg-chart-1/10 text-chart-1' },
}

export function ActivityLogPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const [category, setCategory] = useState<ActivityLogCategory | 'ALL'>('ALL')

  // Filtering is server-side now — the log grows without bound, so pulling it
  // all down to filter here stops working fairly quickly.
  const { data: page, isPending } = useActivityLog({ category: category === 'ALL' ? undefined : category })
  const data = page?.items ?? []

  return (
    <div>
      <PageHeader
        title={t('activityLog.title')}
        description={t('activityLog.description')}
        actions={
          <Select value={category} onValueChange={(v) => setCategory(v as typeof category)}>
            <SelectTrigger className="w-48" aria-label={t('activityLog.filterByCategory')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('activityLog.allCategories')}</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {t(`activityLog.categories.${c}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {isPending ? (
        <div className="rounded-lg border border-border bg-card p-4">
          <ListRowsSkeleton count={6} />
        </div>
      ) : data.length === 0 ? (
        <EmptyState icon={History} title={t('activityLog.empty')} />
      ) : (
        <ol className="rounded-lg border border-border bg-card p-4">
          {data.map((entry: ActivityLogEntry, index) => {
            const meta = CATEGORY_META[entry.category]
            const Icon = meta.icon
            const isLast = index === data.length - 1
            return (
              <li key={entry.id} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div aria-hidden className={`flex size-9 shrink-0 items-center justify-center rounded-full ${meta.className}`}>
                    <Icon className="size-4" />
                  </div>
                  {!isLast && <div aria-hidden className="mt-1 w-px flex-1 bg-border" />}
                </div>
                <div className={isLast ? 'flex-1 pb-1' : 'flex-1 pb-6'}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-foreground">
                      <span className="font-medium">{entry.actor?.name ?? t('activityLog.systemActor')}</span>{' '}
                      <span className="text-muted-foreground">
                        {t(`activityLog.actions.${entry.action}`, { defaultValue: entry.action.replace(/_/g, ' ') })}
                      </span>
                    </p>
                    <Badge variant="outline" className="shrink-0">
                      {t(`activityLog.categories.${entry.category}`)}
                    </Badge>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{entry.entityLabel}</p>
                  <p className="mt-1 text-xs text-muted-foreground/70">
                    {new Date(entry.createdAt).toLocaleString(isAr ? 'ar' : 'en', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
