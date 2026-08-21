import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

interface RelatedCoverageEntry {
  title: string
  url: string
  source: string
}

interface NewsTickerItemDto {
  id: string
  title: string
  link: string
  sourceName: string
  language: string
  publishedAt: string
  relatedCoverage: RelatedCoverageEntry[] | null
}

async function fetchNewsItem(id: string): Promise<NewsTickerItemDto | null> {
  const res = await fetch(`/api/v1/news-ticker/${id}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error('Failed to load news item')
  return res.json()
}

export function NewsDetailPage() {
  const { t, i18n } = useTranslation('news')
  const { id } = useParams<{ id: string }>()
  const isAr = i18n.language === 'ar'
  const ArrowIcon = isAr ? ArrowRight : ArrowLeft

  const { data: item, isPending } = useQuery({
    queryKey: ['news-ticker-item', id],
    queryFn: () => fetchNewsItem(id!),
    enabled: Boolean(id),
  })

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-12">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-4 w-40" />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-muted-foreground">{t('detail.notFound')}</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent-text hover:underline">
        <ArrowIcon className="size-4" />
        {t('detail.back')}
      </Link>

      <p className="text-xs font-semibold tracking-wide text-accent-text uppercase">{item.sourceName}</p>
      <h1 className="mt-2 text-balance font-heading text-2xl text-foreground sm:text-3xl">{item.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {new Date(item.publishedAt).toLocaleString(isAr ? 'ar' : 'en', {
          dateStyle: 'long',
          timeStyle: 'short',
        })}
      </p>

      <div className="mt-6 rounded-lg border border-s-4 border-s-accent bg-muted/40 p-6">
        <p className="text-sm leading-relaxed text-muted-foreground">{t('detail.disclaimer')}</p>
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-text hover:underline"
        >
          {t('detail.viewOriginal')}
          <ExternalLink className="size-4" aria-hidden />
        </a>
      </div>

      {item.relatedCoverage && item.relatedCoverage.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {t('detail.relatedCoverage')}
          </h2>
          <ul className="space-y-2">
            {item.relatedCoverage.map((entry) => (
              <li key={entry.url}>
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-2 rounded-lg border border-border p-3 transition-colors hover:border-accent hover:bg-muted/40"
                >
                  <ExternalLink aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground group-hover:text-accent-text" />
                  <span>
                    <span className="block text-sm font-medium text-foreground">{entry.title}</span>
                    <span className="text-xs text-muted-foreground">{entry.source}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
