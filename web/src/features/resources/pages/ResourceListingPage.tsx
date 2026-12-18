import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FolderOpen, Play } from 'lucide-react'
import { useResources } from '../hooks/useResources'
import { getResourceVisual } from '../resourceTypeConfig'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

export function ResourceListingPage() {
  const { t, i18n } = useTranslation(['resources', 'common'])
  const isAr = i18n.language === 'ar'
  const { data: resources, isPending } = useResources()

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader title={t('listing.title')} description={t('listing.description')} />
      {isPending ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="flex items-start gap-4 p-4">
                <Skeleton className="size-12 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4.5 w-1/2" />
                  <Skeleton className="h-3.5 w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : resources && resources.length === 0 ? (
        <EmptyState icon={FolderOpen} title={t('listing.empty', 'No resources yet')} variant="public" />
      ) : (
        <div className="space-y-4">
          {resources?.map((r) => {
            const visual = getResourceVisual(r)
            const Icon = visual.icon
            return (
              <Link key={r.id} to={`/resources/${r.id}`} className="block">
                <Card className="group overflow-hidden border-s-4 border-s-accent transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/10">
                  <CardContent className="flex items-start gap-4 p-4">
                    <div className={`relative flex size-12 shrink-0 items-center justify-center rounded-lg ${visual.tileClass}`}>
                      <Icon aria-hidden className="size-6" />
                      {r.videoUrl && (
                        <span className="absolute -end-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                          <Play aria-hidden className="ms-px size-2.5 fill-current" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="line-clamp-1 font-heading text-base text-foreground transition-colors group-hover:text-primary">
                        {isAr ? r.titleAr : r.titleEn}
                      </h3>
                      <p className="line-clamp-2 text-sm text-muted-foreground">{isAr ? r.descriptionAr : r.descriptionEn}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">{t(visual.labelKey)}</Badge>
                        {r.videoUrl && <Badge variant="outline">{t('media.video', { ns: 'common' })}</Badge>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
