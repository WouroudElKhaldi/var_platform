import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useStaticPage } from '../hooks/useStaticPages'
import { StaticPageHero } from './StaticPageHero'
import { CardsLayout, DocumentLayout } from './StaticPageBody'
import { StepsLayout } from './StaticPageSteps'
import { EmptyState } from '@/components/composite/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'

interface StaticPageViewProps {
  slug: string
  /** Extra content rendered after the sections (stats, team grid, contact CTA). */
  children?: ReactNode
}

/**
 * Renders one editable page by slug. The `layout` field in the content decides
 * which body renderer runs, so staff can restyle a page from the dashboard
 * without a code change, and all seven About-menu pages share one hero,
 * one loading state and one empty state.
 */
export function StaticPageView({ slug, children }: StaticPageViewProps) {
  const { t } = useTranslation('static')
  const { data: page, isPending } = useStaticPage(slug)

  if (isPending) {
    return (
      <div>
        <Skeleton className="h-64 w-full rounded-none" />
        <div className="mx-auto max-w-4xl space-y-4 px-4 py-14">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    )
  }

  // null (not undefined) means the slug genuinely isn't in the data — e.g. an
  // admin renamed it — so say so rather than rendering an empty shell.
  if (!page) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState title={t('page.missing')} description={t('page.missingDescription')} variant="public" />
      </div>
    )
  }

  return (
    <div>
      <StaticPageHero page={page} />
      {page.layout === 'steps' && <StepsLayout page={page} />}
      {page.layout === 'cards' && <CardsLayout page={page} />}
      {(page.layout === 'document' || page.layout === 'about') && <DocumentLayout page={page} />}
      {children}
    </div>
  )
}
