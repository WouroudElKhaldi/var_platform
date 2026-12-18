import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { useWorkshops, workshopStatus } from '../hooks/useWorkshops'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Calendar, CalendarDays, MapPin } from 'lucide-react'
import { useMotionPreset } from '@/lib/motion-utils'

export function WorkshopListingPage() {
  const { t, i18n } = useTranslation('workshops')
  const isAr = i18n.language === 'ar'
  const { data: workshops, isPending } = useWorkshops()
  const { fade } = useMotionPreset()

  const now = Date.now()
  const upcoming = workshops?.filter((w) => new Date(w.startsAt).getTime() >= now) ?? []
  const past = workshops?.filter((w) => new Date(w.startsAt).getTime() < now) ?? []

  function renderList(list: typeof upcoming) {
    if (list.length === 0) return <EmptyState icon={CalendarDays} title={t('listing.empty')} variant="public" />
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((w) => {
          const status = workshopStatus(w)
          return (
            <Link key={w.id} to={`/workshops/${w.slug}`}>
              <Card className="group h-full overflow-hidden border-s-4 border-s-accent py-0 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-primary/15">
                <div className="relative flex aspect-16/9 w-full items-center justify-center overflow-hidden bg-primary">
                  {w.coverImageUrl ? (
                    <img
                      src={w.coverImageUrl}
                      alt=""
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-linear-to-br from-primary to-primary/70">
                      <CalendarDays aria-hidden className="size-16 text-secondary/20 transition-transform duration-500 group-hover:scale-110" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent" />

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <Badge variant="outline" className="border-white/40 bg-black/30 text-white backdrop-blur-sm">
                      {t(`format.${w.format}`)}
                    </Badge>
                    <Badge variant={status === 'open' ? 'default' : 'secondary'}>{t(`status.${status}`)}</Badge>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 space-y-1.5 p-4">
                    <h3 className="text-balance font-heading text-base text-white transition-colors group-hover:text-secondary sm:text-lg">
                      {isAr ? w.titleAr : w.titleEn}
                    </h3>
                    <div className="space-y-1 text-sm text-white/75">
                      <p className="flex items-center gap-1.5">
                        <Calendar aria-hidden className="size-3.5" />
                        {new Date(w.startsAt).toLocaleDateString(isAr ? 'ar' : 'en', { dateStyle: 'medium' })}
                      </p>
                      {w.locationOrPlatformNote && (
                        <p className="flex items-center gap-1.5">
                          <MapPin aria-hidden className="size-3.5" />
                          {w.locationOrPlatformNote}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          )
        })}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader title={t('listing.title')} description={t('listing.description')} />
      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-16/9 w-full" />
          ))}
        </div>
      ) : (
        <Tabs defaultValue="upcoming">
          <TabsList>
            <TabsTrigger value="upcoming">{t('listing.upcoming')}</TabsTrigger>
            <TabsTrigger value="past">{t('listing.past')}</TabsTrigger>
          </TabsList>
          <TabsContent value="upcoming" className="mt-6">
            <motion.div {...fade(0)}>{renderList(upcoming)}</motion.div>
          </TabsContent>
          <TabsContent value="past" className="mt-6">
            <motion.div {...fade(0)}>{renderList(past)}</motion.div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
