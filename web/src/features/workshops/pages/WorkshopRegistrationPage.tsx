import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Clock } from 'lucide-react'
import { useWorkshop, workshopStatus } from '../hooks/useWorkshops'
import { DynamicRegistrationForm } from '../components/DynamicRegistrationForm'
import { EmptyState } from '@/components/composite/EmptyState'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'

export function WorkshopRegistrationPage() {
  const { t, i18n } = useTranslation('workshops')
  const { slug = '' } = useParams()
  const isAr = i18n.language === 'ar'
  const { data: workshop, isPending } = useWorkshop(slug)
  const [result, setResult] = useState<'registered' | 'waitlisted' | null>(null)

  if (isPending) {
    return (
      <div className="mx-auto max-w-xl space-y-6 px-4 py-8">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
        <FormSectionSkeleton fields={4} />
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

  if (result) {
    const waitlisted = result === 'waitlisted'
    return (
      // role="status" + aria-live announces the outcome to screen-reader users —
      // this content replaces the form in place rather than navigating, so nothing
      // else would tell them the submission succeeded.
      <div
        role="status"
        aria-live="polite"
        className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center"
      >
        {waitlisted ? (
          <Clock aria-hidden className="size-10 text-accent-text" />
        ) : (
          <CheckCircle2 aria-hidden className="size-10 text-accent-text" />
        )}
        <h1 className="text-balance text-xl font-semibold text-foreground">
          {t(waitlisted ? 'registration.waitlisted' : 'registration.success')}
        </h1>
        <p className="text-muted-foreground">{t(waitlisted ? 'registration.waitlistedBody' : 'registration.successBody')}</p>
      </div>
    )
  }

  function handleSubmit() {
    const status = workshopStatus(workshop!)
    setResult(status === 'full' ? 'waitlisted' : 'registered')
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-balance font-heading text-2xl text-foreground">{t('registration.title')}</h1>
        <p className="text-muted-foreground">{isAr ? workshop.titleAr : workshop.titleEn}</p>
      </div>
      <DynamicRegistrationForm fields={workshop.formFields} onSubmit={handleSubmit} submitLabel={t('registration.submit')} />
    </div>
  )
}
