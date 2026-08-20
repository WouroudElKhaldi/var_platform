import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { FileCheck, Eye, ClipboardCheck, Inbox } from 'lucide-react'
import { mockFactChecks, mockVerdicts, mockSubmissions } from '@/mocks'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { StatCard } from '@/components/composite/StatCard'

// Recharts elements below pull their fill/stroke from the same --chart-1..5
// custom properties registered in index.css's @theme inline block, so the
// dashboard's charts share one palette instead of Recharts' own defaults.
const CHART_COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
]

export function AnalyticsPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'

  const verdictData = mockVerdicts
    .map((v) => ({
      name: isAr ? v.labelAr : v.labelEn,
      count: mockFactChecks.filter((fc) => fc.verdict?.id === v.id && fc.status === 'PUBLISHED').length,
      // Verdict colors are the same semantic palette used on verdict badges
      // site-wide (green=true, red=false, etc.) — kept as-is rather than
      // recolored, since scanability there depends on that mapping staying
      // consistent everywhere it appears.
      color: v.color,
    }))
    .filter((d) => d.count > 0)

  const submissionsByDay = Object.entries(
    mockSubmissions.reduce<Record<string, number>>((acc, s) => {
      const day = new Date(s.createdAt).toLocaleDateString(isAr ? 'ar' : 'en', { month: 'short', day: 'numeric' })
      acc[day] = (acc[day] ?? 0) + 1
      return acc
    }, {}),
  ).map(([day, count]) => ({ day, count }))

  const topFactChecks = [...mockFactChecks].sort((a, b) => b.viewCount - a.viewCount).slice(0, 5)

  const publishedTotal = mockFactChecks.filter((fc) => fc.status === 'PUBLISHED').length
  const totalViews = mockFactChecks.reduce((sum, fc) => sum + fc.viewCount, 0)
  const pendingReview = mockFactChecks.filter((fc) => fc.status === 'SUBMITTED_FOR_REVIEW').length
  const newSubmissions = mockSubmissions.filter((s) => s.status === 'NEW').length

  return (
    <div className="space-y-6">
      <PageHeader title={t('analytics.title')} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('analytics.kpis.published')} value={publishedTotal} icon={FileCheck} />
        <StatCard label={t('analytics.kpis.totalViews')} value={totalViews.toLocaleString()} icon={Eye} />
        <StatCard
          label={t('analytics.kpis.pendingReview')}
          value={pendingReview}
          icon={ClipboardCheck}
          tone={pendingReview > 0 ? 'attention' : 'neutral'}
        />
        <StatCard label={t('analytics.kpis.newSubmissions')} value={newSubmissions} icon={Inbox} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <FormSection title={t('analytics.verdictDistribution')}>
          {/* Recharts' SVG output has no accessible name of its own — role="img"
              plus this label is the minimal text alternative until a real
              accessible-table fallback exists. */}
          <div role="img" aria-label={t('analytics.verdictDistributionAlt')}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={verdictData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {verdictData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </FormSection>

        <FormSection title={t('analytics.submissionsOverTime')}>
          <div role="img" aria-label={t('analytics.submissionsOverTimeAlt')}>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={submissionsByDay}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Line type="monotone" dataKey="count" stroke={CHART_COLORS[0]} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </FormSection>
      </div>

      <FormSection title={t('analytics.topFactChecks')}>
        <ol className="space-y-3">
          {topFactChecks.map((fc, i) => (
            <li key={fc.id} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3">
                <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  {i + 1}
                </span>
                <span className="line-clamp-1 text-foreground">{isAr ? fc.titleAr : fc.titleEn}</span>
              </div>
              <span className="shrink-0 text-muted-foreground">
                {fc.viewCount.toLocaleString()} {t('analytics.views')}
              </span>
            </li>
          ))}
        </ol>
      </FormSection>
    </div>
  )
}
