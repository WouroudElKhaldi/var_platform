import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ExternalLink, Archive, MessageSquareQuote } from 'lucide-react'
import { useFactCheck } from '../hooks/useFactChecks'
import { VerdictBadge } from '@/components/composite/VerdictBadge'
import { EmptyState } from '@/components/composite/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { CommentSection } from '@/features/comments/components/CommentSection'
import { useMotionPreset } from '@/lib/motion-utils'

export function FactCheckDetailPage() {
  const { t, i18n } = useTranslation(['factChecks', 'common'])
  const { slug = '' } = useParams()
  const { data: factCheck, isPending } = useFactCheck(slug)
  const isAr = i18n.language === 'ar'
  const { fade, reveal } = useMotionPreset()

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!factCheck) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title={t('detail.notFound')} />
      </div>
    )
  }

  const title = isAr ? factCheck.titleAr : factCheck.titleEn
  const claimBody = isAr ? factCheck.claimBodyAr : factCheck.claimBodyEn
  const responseBody = isAr ? factCheck.responseBodyAr : factCheck.responseBodyEn

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      {/* Sequential reveal in reading order — Claim, then Verdict (the badge's
          own stamp animation), then Response/Evidence. Plays once on first
          paint of this page (fresh mount per slug), not on scroll. */}
      <motion.header {...fade(0)} className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {factCheck.verdict && <VerdictBadge verdict={factCheck.verdict} />}
          {factCheck.category && (
            <Badge variant="outline">{isAr ? factCheck.category.nameAr : factCheck.category.nameEn}</Badge>
          )}
        </div>
        <h1 className="text-balance font-heading text-3xl text-foreground">{title}</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span>
            {t('detail.by')} {factCheck.author.name}
          </span>
          {factCheck.publishedAt && (
            <>
              <span aria-hidden>·</span>
              <time dateTime={factCheck.publishedAt}>
                {new Date(factCheck.publishedAt).toLocaleDateString(isAr ? 'ar' : 'en', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </time>
            </>
          )}
        </div>
      </motion.header>

      {(factCheck.videoUrl || factCheck.coverImageUrl) && (
        <motion.div {...fade(0.05)} className="mb-8">
          {factCheck.videoUrl ? (
            // eslint-disable-next-line jsx-a11y/media-has-caption -- mock demo video, no real transcript to caption yet
            <video src={factCheck.videoUrl} controls className="aspect-video w-full rounded-lg bg-black object-cover" />
          ) : (
            <img src={factCheck.coverImageUrl!} alt="" className="aspect-video w-full rounded-lg object-cover" />
          )}
        </motion.div>
      )}

      {/* Claim / Response — two explicit sections, not one freeform body. See
          product.md "Fact-check content structure." */}
      <motion.section
        {...fade(0.1)}
        className="relative mb-8 overflow-hidden rounded-lg border-s-4 border-s-accent bg-muted/40 p-6"
      >
        <span aria-hidden className="pointer-events-none absolute -top-2 start-2 select-none font-heading text-7xl text-accent/10">
          “
        </span>
        <div className="relative z-10">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <MessageSquareQuote aria-hidden className="size-4" />
            {t('detail.claim')}
          </h2>
          <p className="leading-relaxed text-foreground">{claimBody}</p>
        </div>
      </motion.section>

      <motion.section {...fade(0.2)} className="mb-8 rounded-lg border border-border bg-card p-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {t('detail.response')}
        </h2>
        <p className="leading-relaxed text-foreground">{responseBody}</p>
      </motion.section>

      {factCheck.sources.length > 0 && (
        <motion.section {...reveal(0)} className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {t('detail.sources')}
          </h2>
          <ul className="space-y-3">
            {factCheck.sources.map((source) => (
              <li key={source.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />
                  <span className="font-medium text-foreground">{isAr ? source.labelAr : source.labelEn}</span>
                  {source.isRightOfReply && <Badge variant="secondary">{t('detail.rightOfReply')}</Badge>}
                </div>
                <div className="mt-2 flex flex-wrap gap-4 text-sm">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xs text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <ExternalLink aria-hidden className="size-3.5" />
                    {t('detail.viewSource')}
                  </a>
                  {source.archivedUrl && (
                    <a
                      href={source.archivedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xs text-muted-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <Archive aria-hidden className="size-3.5" />
                      {t('detail.archivedCopy')}
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </motion.section>
      )}

      {factCheck.tags.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {factCheck.tags.map((tag) => (
            <Link key={tag.id} to={`/fact-checks?tag=${tag.slug}`}>
              <Badge variant="outline">#{isAr ? tag.nameAr : tag.nameEn}</Badge>
            </Link>
          ))}
        </div>
      )}

      <CommentSection factCheckId={factCheck.id} />
    </article>
  )
}
