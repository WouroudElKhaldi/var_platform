import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { Calendar, MapPin, Users } from 'lucide-react'
import { useWorkshop, workshopStatus } from '../hooks/useWorkshops'
import { EmptyState } from '@/components/composite/EmptyState'
import { DetailSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export function WorkshopDetailPage() {
  const { t, i18n } = useTranslation('workshops')
  const { slug = '' } = useParams()
  const isAr = i18n.language === 'ar'
  const { data: workshop, isPending } = useWorkshop(slug)

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <DetailSkeleton className="max-w-3xl" />
      </div>
    )
  }

  if (!workshop) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title={t('detail.notFound')} />
      </div>
    )
  }

  const status = workshopStatus(workshop)
  const seatsLeft = workshop.capacity !== null ? workshop.capacity - workshop.registeredCount : null

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{t(`format.${workshop.format}`)}</Badge>
        <Badge variant={status === 'open' ? 'default' : 'secondary'}>{t(`status.${status}`)}</Badge>
      </div>

      <h1 className="text-balance font-heading text-3xl text-foreground">{isAr ? workshop.titleAr : workshop.titleEn}</h1>
      <p className="leading-relaxed text-muted-foreground">
        {isAr ? workshop.descriptionAr : workshop.descriptionEn}
      </p>

      {/* bg-sidebar, not bg-primary — --primary flips to gold in dark mode,
          which would make the text-accent gold icons below disappear
          against it. --sidebar stays navy in both themes. */}
      <div className="grid gap-4 rounded-lg bg-sidebar p-5 text-sm text-sidebar-foreground sm:grid-cols-3">
        <div className="flex items-center gap-3">
          <Calendar aria-hidden className="size-4 shrink-0 text-accent" />
          <div>
            <div className="text-sidebar-foreground/70">{t('detail.date')}</div>
            <div>
              {new Date(workshop.startsAt).toLocaleString(isAr ? 'ar' : 'en', { dateStyle: 'medium', timeStyle: 'short' })}
            </div>
          </div>
        </div>
        {workshop.locationOrPlatformNote && (
          <div className="flex items-center gap-3">
            <MapPin aria-hidden className="size-4 shrink-0 text-accent" />
            <div>
              <div className="text-sidebar-foreground/70">{t('detail.location')}</div>
              <div>{workshop.locationOrPlatformNote}</div>
            </div>
          </div>
        )}
        {seatsLeft !== null && (
          <div className="flex items-center gap-3">
            <Users aria-hidden className="size-4 shrink-0 text-accent" />
            <div>
              <div className="text-sidebar-foreground/70">{t('detail.capacity')}</div>
              <div>{t('detail.seatsLeft', { count: Math.max(seatsLeft, 0) })}</div>
            </div>
          </div>
        )}
      </div>

      {status === 'closed' ? (
        // `disabled` has no effect on an <a> (via Button asChild) — the `:disabled`
        // CSS pseudo-class doesn't match anchors, so it would stay fully clickable
        // and focusable with no visual or assistive-tech indication. Render a real
        // disabled <button> instead when registration is closed.
        <Button size="lg" disabled aria-disabled="true">
          {t('detail.register')}
        </Button>
      ) : (
        <Button asChild size="lg">
          <Link to={`/workshops/${workshop.slug}/register`}>{t('detail.register')}</Link>
        </Button>
      )}
    </div>
  )
}
