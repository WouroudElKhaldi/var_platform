import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Inbox, ClipboardCheck, UserCheck, TrendingUp } from 'lucide-react'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { mockSubmissions, mockFactChecks } from '@/mocks'
import { StatCard } from '@/components/composite/StatCard'
import { FormSection } from '@/components/composite/FormSection'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { getInitials } from '@/lib/utils'

function greetingKey(hour: number) {
  if (hour < 12) return 'home.greetingMorning'
  if (hour < 18) return 'home.greetingAfternoon'
  return 'home.greetingEvening'
}

interface AttentionItem {
  id: string
  kind: 'submission' | 'factCheck'
  title: string
  statusLabel: string
  date: string
  path: string
}

export function DashboardHomePage() {
  const { t, i18n } = useTranslation('dashboard')
  const { user } = useCurrentUser()
  const navigate = useNavigate()
  const isAr = i18n.language === 'ar'

  const newCount = mockSubmissions.filter((s) => s.status === 'NEW').length
  const assignedCount = mockSubmissions.filter((s) => s.assignee?.id === 'u-karim').length
  const pendingReview = mockFactChecks.filter((fc) => fc.status === 'SUBMITTED_FOR_REVIEW').length
  const publishedThisMonth = mockFactChecks.filter((fc) => fc.status === 'PUBLISHED').length

  // Everything that's new/pending and needs a human to act on it, merged
  // from both queues into one glanceable table — this is a daily-use home
  // screen, not just a stat wall.
  const attentionItems: AttentionItem[] = [
    ...mockSubmissions
      .filter((s) => s.status === 'NEW' || s.status === 'TRIAGED' || s.status === 'SUBMITTED_FOR_REVIEW')
      .map((s) => ({
        id: s.id,
        kind: 'submission' as const,
        title: s.claimText ?? s.linkUrl ?? t('home.untitled'),
        statusLabel: t(`submissionStatus.${s.status}`),
        date: s.updatedAt,
        path: `/dashboard/submissions/${s.id}`,
      })),
    ...mockFactChecks
      .filter((fc) => fc.status === 'SUBMITTED_FOR_REVIEW')
      .map((fc) => ({
        id: fc.id,
        kind: 'factCheck' as const,
        title: isAr ? fc.titleAr : fc.titleEn,
        statusLabel: t(`contentStatus.${fc.status}`),
        date: fc.updatedAt,
        path: `/dashboard/fact-checks/${fc.id}`,
      })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const recentlyPublished = [...mockFactChecks]
    .filter((fc) => fc.status === 'PUBLISHED')
    .sort((a, b) => new Date(b.publishedAt ?? 0).getTime() - new Date(a.publishedAt ?? 0).getTime())
    .slice(0, 5)

  const columns: DataTableColumn<AttentionItem>[] = [
    {
      header: t('home.attentionColumns.title'),
      accessor: (item) => <span className="line-clamp-1 max-w-xs">{item.title}</span>,
    },
    {
      header: t('home.attentionColumns.kind'),
      accessor: (item) => <Badge variant="outline">{t(`home.kind.${item.kind}`)}</Badge>,
    },
    { header: t('home.attentionColumns.status'), accessor: (item) => <Badge>{item.statusLabel}</Badge> },
    {
      header: t('home.attentionColumns.date'),
      accessor: (item) => new Date(item.date).toLocaleDateString(isAr ? 'ar' : 'en', { month: 'short', day: 'numeric' }),
    },
  ]

  const attentionCount = attentionItems.length
  const summaryKey = attentionCount === 0 ? 'home.summaryZero' : attentionCount === 1 ? 'home.summaryOne' : 'home.summaryMany'

  return (
    <div className="space-y-6">
      {/* The one page every staff member sees first, every day — a real
          "front door" moment (matches the public hero/footer's navy +
          dot-grid + gold-blur brand treatment) instead of the plain
          PageHeader used everywhere else in the dashboard. Still zero
          motion: the personality comes from static color/texture/layout,
          not animation. */}
      <section className="relative overflow-hidden rounded-2xl bg-sidebar p-6 text-sidebar-foreground sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '20px 20px' }}
          aria-hidden
        />
        <div className="pointer-events-none absolute -inset-e-16 -top-16 size-72 rounded-full bg-accent/20 blur-3xl" aria-hidden />

        <div className="relative flex flex-wrap items-center gap-4">
          {user && (
            <Avatar size="lg" className="ring-2 ring-white/15">
              {user.image && <AvatarImage src={user.image} alt="" />}
              <AvatarFallback className="bg-accent/20 font-heading text-accent">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm text-sidebar-foreground/70">{t(greetingKey(new Date().getHours()))}</p>
            <h1 className="font-heading text-2xl text-sidebar-foreground sm:text-3xl">
              {user ? t('home.welcome', { name: user.name }) : t('home.title')}
            </h1>
            <p className="mt-1.5 text-sm text-sidebar-foreground/70">{t(summaryKey, { count: attentionCount })}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('home.newSubmissions')} value={newCount} icon={Inbox} />
        <StatCard label={t('home.assignedToMe')} value={assignedCount} icon={UserCheck} />
        <StatCard
          label={t('home.pendingReview')}
          value={pendingReview}
          icon={ClipboardCheck}
          tone={pendingReview > 0 ? 'attention' : 'neutral'}
        />
        <StatCard label={t('home.publishedThisMonth')} value={publishedThisMonth} icon={TrendingUp} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FormSection title={t('home.needsAttention')} description={t('home.needsAttentionDescription')}>
            <DataTable
              caption={t('home.needsAttention')}
              columns={columns}
              data={attentionItems}
              keyExtractor={(item) => `${item.kind}-${item.id}`}
              onRowClick={(item) => navigate(item.path)}
              emptyState={<EmptyState title={t('home.attentionEmpty')} />}
            />
          </FormSection>
        </div>

        <FormSection title={t('home.recentActivity')}>
          {recentlyPublished.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('home.recentActivityEmpty')}</p>
          ) : (
            <ul>
              {recentlyPublished.map((fc) => (
                <li key={fc.id} className="border-b border-border py-3 first:pt-0 last:border-0 last:pb-0">
                  <p className="line-clamp-1 text-sm font-medium text-foreground">{isAr ? fc.titleAr : fc.titleEn}</p>
                  <p className="text-xs text-muted-foreground">
                    {fc.publishedAt &&
                      new Date(fc.publishedAt).toLocaleDateString(isAr ? 'ar' : 'en', { month: 'short', day: 'numeric' })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      </div>
    </div>
  )
}
