import { useTranslation } from 'react-i18next'
import type { FactCheck } from '@/types'
import { ContentCard } from '@/components/composite/ContentCard'
import { VerdictBadge } from '@/components/composite/VerdictBadge'

export function FactCheckCard({ factCheck, variant }: { factCheck: FactCheck; variant?: 'default' | 'lead' }) {
  const { t, i18n } = useTranslation('common')
  const isAr = i18n.language === 'ar'

  return (
    <ContentCard
      to={`/fact-checks/${factCheck.slug}`}
      coverImageUrl={factCheck.coverImageUrl}
      videoUrl={factCheck.videoUrl}
      videoLabel={t('media.video')}
      // Slug, not id — stable across seeds/environments, so a given fact-check
      // keeps the same generated cover art everywhere.
      artSeed={factCheck.slug}
      edgeColor={factCheck.verdict?.color}
      variant={variant}
      title={isAr ? factCheck.titleAr : factCheck.titleEn}
      excerpt={isAr ? factCheck.summaryAr : factCheck.summaryEn}
      badge={factCheck.verdict ? <VerdictBadge verdict={factCheck.verdict} /> : undefined}
      meta={
        factCheck.publishedAt &&
        new Date(factCheck.publishedAt).toLocaleDateString(isAr ? 'ar' : 'en', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      }
    />
  )
}
