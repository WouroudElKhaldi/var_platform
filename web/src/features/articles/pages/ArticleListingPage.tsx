import { useTranslation } from 'react-i18next'
import { useArticles } from '../hooks/useArticles'
import { ContentCard } from '@/components/composite/ContentCard'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'

export function ArticleListingPage() {
  const { t, i18n } = useTranslation(['articles', 'common'])
  const isAr = i18n.language === 'ar'
  const { data: articles, isPending } = useArticles()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader title={t('listing.title')} description={t('listing.description')} />
      {isPending ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : articles && articles.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ContentCard
              key={a.id}
              to={`/articles/${a.slug}`}
              coverImageUrl={a.coverImageUrl}
              videoUrl={a.videoUrl}
              videoLabel={t('media.video', { ns: 'common' })}
              title={isAr ? a.titleAr : a.titleEn}
              excerpt={isAr ? a.summaryAr : a.summaryEn}
            />
          ))}
        </div>
      ) : (
        <EmptyState title={t('listing.empty')} />
      )}
    </div>
  )
}
