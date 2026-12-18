import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Inbox, ClipboardCheck, UserCheck, TrendingUp, ArrowUpRight } from 'lucide-react'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { useSubmissionCounts, useSubmissions } from '@/features/submissions/hooks/useSubmissions'
import { useStaffFactChecks } from '@/features/fact-checks/hooks/useFactChecks'
import { StatCard } from '@/components/composite/StatCard'
import { FormSection } from '@/components/composite/FormSection'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { StatCardRowSkeleton, ListRowsSkeleton } from '@/components/composite/skeletons'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { getInitials } from '@/lib/utils'
import { useMotionPreset } from '@/lib/motion-utils'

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
  const { stagger, staggerChild } = useMotionPreset()

  // All server-scoped: a holder of `view_reports_assigned` gets only their own
  // rows back, so these counts are already correct per-viewer without any
  // client-side filtering by user id.
  const { data: submissionCounts, isPending: countsPending } = useSubmissionCounts()
  const { data: submissions = [], isPending: submissionsPending } = useSubmissions()
  const { data: reviewPage, isPending: reviewPending } = useStaffFactChecks({ status: 'SUBMITTED_FOR_REVIEW' })
  const { data: publishedPage, isPending: publishedPending } = useStaffFactChecks({ status: 'PUBLISHED', pageSize: 5 })

  const isPending = countsPending || submissionsPending || reviewPending || publishedPending

  const pendingReviewItems = reviewPage?.items ?? []
  const recentlyPublished = publishedPage?.items ?? []

  const newCount = submissionCounts?.NEW ?? 0
  // "Assigned to me" now means exactly that: the list is already scoped to the
  // caller, where the old version hardcoded a mock user id.
  const assignedCount = submissions.filter((s) => s.assignee?.id === user?.id).length
  const pendingReview = reviewPage?.total ?? 0
  const publishedThisMonth = publishedPage?.total ?? 0

  // Everything that's new/pending and needs a human to act on it, merged
  // from both queues into one glanceable table — this is a daily-use home
  // screen, not just a stat wall.
  const attentionItems: AttentionItem[] = [
    ...submissions
      .filter((s) => s.status === 'NEW' || s.status === 'TRIAGED' || s.status === 'SUBMITTED_FOR_REVIEW')
      .map((s) => ({
        id: s.id,
        kind: 'submission' as const,
        title: s.claimText ?? s.linkUrl ?? t('home.untitled'),
        statusLabel: t(`submissionStatus.${s.status}`),
        date: s.updatedAt,
        path: `/dashboard/submissions/${s.id}`,
      })),
    ...pendingReviewItems.map((fc) => ({
      id: fc.id,
      kind: 'factCheck' as const,
      title: isAr ? fc.titleAr : fc.titleEn,
      statusLabel: t(`contentStatus.${fc.status}`),
      date: fc.updatedAt,
      path: `/dashboard/fact-checks/${fc.id}`,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const columns: DataTableColumn<AttentionItem>[] = [
    {
      header: t('home.attentionColumns.title'),
      accessor: (item) => <span className="line-clamp-1 max-w-xs font-medium">{item.title}</span>,
    },
    {
      header: t('home.attentionColumns.kind'),
      accessor: (item) => <Badge variant="outline">{t(`home.kind.${item.kind}`)}</Badge>,
    },
    { header: t('home.attentionColumns.status'), accessor: (item) => <Badge>{item.statusLabel}</Badge> },
    {
      header: t('home.attentionColumns.date'),
      accessor: (item) => (
        <span className="tabular-nums">
          {new Date(item.date).toLocaleDateString(isAr ? 'ar' : 'en', { month: 'short', day: 'numeric' })}
        </span>
      ),
    },
  ]

  const attentionCount = attentionItems.length
  const summaryKey = attentionCount === 0 ? 'home.summaryZero' : attentionCount === 1 ? 'home.summaryOne' : 'home.summaryMany'

  return (
    <div className="space-y-6">
      {/* The one page every staff member sees first, every day — a real
          "front door" moment (matching the public hero's navy + dot-grid +
          gold-bloom brand treatment) instead of the plain PageHeader used
          everywhere else in the dashboard. The bloom drifts slowly; nothing
          else here moves, so the page feels inhabited without becoming
          distracting during actual editorial work. */}
      <section className="surface-dots surface-dots-sm relative overflow-hidden rounded-2xl bg-brand p-6 text-brand-foreground sm:p-8">
        <div aria-hidden className="bloom bloom-drift -top-24 size-80 -inset-e-16" style={{ opacity: 0.18 }} />

        <div className="relative z-10 flex flex-wrap items-center gap-4">
          {user && (
            <Avatar size="lg" className="ring-2 ring-accent/30">
              {user.image && <AvatarImage src={user.image} alt="" />}
              <AvatarFallback className="bg-accent/20 font-heading text-accent">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm text-brand-foreground/70">{t(greetingKey(new Date().getHours()))}</p>
            <h1 className="font-heading text-2xl text-brand-foreground sm:text-3xl">
              {user ? t('home.welcome', { name: user.name }) : t('home.title')}
            </h1>
            <p className="mt-1.5 text-sm text-brand-foreground/70">{t(summaryKey, { count: attentionCount })}</p>
          </div>
        </div>
      </section>

      {/* Stat tiles are now shortcuts into the queue each one counts — the
          number and the way to act on it are the same control. */}
      {isPending ? (
        <StatCardRowSkeleton count={4} />
      ) : (
        <motion.div {...stagger(0.06)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <motion.div {...staggerChild}>
            <StatCard
              label={t('home.newSubmissions')}
              value={newCount}
              icon={Inbox}
              onClick={() => navigate('/dashboard/submissions')}
            />
          </motion.div>
          <motion.div {...staggerChild}>
            <StatCard
              label={t('home.assignedToMe')}
              value={assignedCount}
              icon={UserCheck}
              onClick={() => navigate('/dashboard/submissions')}
            />
          </motion.div>
          <motion.div {...staggerChild}>
            <StatCard
              label={t('home.pendingReview')}
              value={pendingReview}
              icon={ClipboardCheck}
              tone={pendingReview > 0 ? 'attention' : 'neutral'}
              onClick={() => navigate('/dashboard/review-queue')}
            />
          </motion.div>
          <motion.div {...staggerChild}>
            <StatCard
              label={t('home.publishedThisMonth')}
              value={publishedThisMonth}
              icon={TrendingUp}
              onClick={() => navigate('/dashboard/fact-checks')}
            />
          </motion.div>
        </motion.div>
      )}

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
              loading={isPending}
            />
          </FormSection>
        </div>

        <FormSection title={t('home.recentActivity')}>
          {isPending ? (
            <ListRowsSkeleton count={4} />
          ) : recentlyPublished.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('home.recentActivityEmpty')}</p>
          ) : (
            <ul>
              {recentlyPublished.map((fc) => (
                <li key={fc.id} className="border-b border-border last:border-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/dashboard/fact-checks/${fc.id}`)}
                    className="group flex w-full items-start gap-2 py-3 text-start transition-colors hover:text-accent-text focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 block text-sm font-medium text-foreground transition-colors group-hover:text-accent-text">
                        {isAr ? fc.titleAr : fc.titleEn}
                      </span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {fc.publishedAt &&
                          new Date(fc.publishedAt).toLocaleDateString(isAr ? 'ar' : 'en', {
                            month: 'short',
                            day: 'numeric',
                          })}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 rtl:-scale-x-100"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      </div>
    </div>
  )
}
