import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { Download, ExternalLink } from 'lucide-react'
import { useResource } from '../hooks/useResources'
import { getResourceVisual } from '../resourceTypeConfig'
import { EmptyState } from '@/components/composite/EmptyState'
import { DetailSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export function ResourceDetailPage() {
  const { t, i18n } = useTranslation('resources')
  const { id = '' } = useParams()
  const isAr = i18n.language === 'ar'
  const { data: resource, isPending } = useResource(id)

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <DetailSkeleton className="max-w-3xl" />
      </div>
    )
  }

  if (!resource) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title={t('detail.notFound')} variant="public" />
      </div>
    )
  }

  const visual = getResourceVisual(resource)
  const Icon = visual.icon
  const href = resource.fileUrl ?? resource.externalUrl ?? undefined
  const isExternal = !resource.fileUrl && !!resource.externalUrl

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div>
        <Badge variant="outline" className="mb-3">
          {t(visual.labelKey)}
        </Badge>
        <h1 className="text-balance font-heading text-3xl text-foreground">{isAr ? resource.titleAr : resource.titleEn}</h1>
      </div>

      {resource.videoUrl && (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- mock demo video, no real transcript to caption yet
        <video src={resource.videoUrl} controls className="aspect-video w-full rounded-lg bg-black object-cover" />
      )}

      <p className="leading-relaxed text-muted-foreground">{isAr ? resource.descriptionAr : resource.descriptionEn}</p>

      <div className="flex items-center gap-4 rounded-lg border border-accent/40 bg-card p-5">
        <div className={`flex size-12 shrink-0 items-center justify-center rounded-lg ${visual.tileClass}`}>
          <Icon aria-hidden className="size-6" />
        </div>
        <div className="flex-1">
          <p className="font-medium text-foreground">{isAr ? resource.titleAr : resource.titleEn}</p>
          <p className="text-sm text-muted-foreground">{t(visual.labelKey)}</p>
        </div>
        {href ? (
          <Button asChild size="lg">
            <a href={href} {...(isExternal ? { target: '_blank', rel: 'noreferrer' } : { download: true })}>
              {isExternal ? <ExternalLink aria-hidden className="me-2 size-4" /> : <Download aria-hidden className="me-2 size-4" />}
              {isExternal ? t('detail.viewLink') : t('detail.download')}
            </a>
          </Button>
        ) : (
          <Button size="lg" disabled aria-disabled="true">
            <Download aria-hidden className="me-2 size-4" />
            {t('detail.download')}
          </Button>
        )}
      </div>
    </div>
  )
}
