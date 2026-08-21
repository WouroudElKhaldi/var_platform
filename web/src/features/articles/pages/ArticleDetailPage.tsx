import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { useArticle } from '../hooks/useArticles'
import { EmptyState } from '@/components/composite/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

export function ArticleDetailPage() {
  const { t, i18n } = useTranslation('articles')
  const { slug = '' } = useParams()
  const isAr = i18n.language === 'ar'
  const { data: article, isPending } = useArticle(slug)

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title={t('detail.notFound')} />
      </div>
    )
  }

  const title = isAr ? article.titleAr : article.titleEn
  const initials = article.author.name?.slice(0, 2)?.toUpperCase() ?? '?'
  // Float direction is physical (Tailwind has no logical float utility) and must flip
  // with reading direction; the margin on the outer edge of the dropped cap is
  // `me-2` (margin-inline-end) in both cases — right in LTR, left in RTL — which
  // matches float-left/LTR and float-right/RTL respectively.
  const dropCapClass = isAr ? 'first-letter:float-right first-letter:me-2' : 'first-letter:float-left first-letter:me-2'

  const originalNewsSummary = isAr ? article.originalNewsSummaryAr : article.originalNewsSummaryEn
  const submittedByName = isAr ? article.originalNewsSubmittedByAr : article.originalNewsSubmittedByEn
  const hasOriginalNews = Boolean(originalNewsSummary || article.originalNewsUrl)

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      {article.videoUrl ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- mock demo video, no real transcript to caption yet
        <video src={article.videoUrl} controls className="aspect-21/9 w-full rounded-lg bg-black object-cover" />
      ) : (
        article.coverImageUrl && (
          <img src={article.coverImageUrl} alt={title} className="aspect-21/9 w-full rounded-lg object-cover" />
        )
      )}
      <header className="space-y-2">
        <h1 className="text-balance font-heading text-3xl text-foreground">{title}</h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Avatar size="sm">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <p>
            {t('detail.by')} {article.author.name}
          </p>
        </div>
      </header>

      {hasOriginalNews && (
        <section className="space-y-2 rounded-lg border border-s-4 border-s-accent bg-muted/40 p-5">
          <p className="text-xs font-semibold tracking-wide text-accent-text uppercase">{t('detail.originalNewsTitle')}</p>
          <p className="text-sm text-muted-foreground">{t('detail.originalNewsIntro')}</p>
          {originalNewsSummary && <p className="leading-relaxed text-foreground">{originalNewsSummary}</p>}
          <p className="text-sm text-muted-foreground">
            {article.originalNewsOrigin === 'SUBMISSION'
              ? submittedByName
                ? t('detail.originSubmissionBy', { name: submittedByName })
                : t('detail.originSubmission')
              : t('detail.originTeam')}
          </p>
          {article.originalNewsUrl && (
            <a
              href={article.originalNewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-sm font-medium text-accent-text hover:underline"
            >
              {t('detail.originalNewsLink')}
            </a>
          )}
        </section>
      )}

      <p className={`leading-relaxed text-foreground first-letter:font-heading first-letter:text-5xl first-letter:leading-none ${dropCapClass}`}>
        {isAr ? article.bodyAr : article.bodyEn}
      </p>
    </article>
  )
}
