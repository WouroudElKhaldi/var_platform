import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { useCategories, useVerdicts } from '@/features/taxonomy/hooks/useTaxonomy'
import {
  useCreateFactCheck,
  useStaffFactCheck,
  useTransitionFactCheck,
  useUpdateFactCheck,
} from '../hooks/useFactChecks'
import type { ContentStatus } from '@/types'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'
import { RichTextEditor } from '@/components/composite/RichTextEditor'
import { Stepper } from '@/components/composite/Stepper'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const STEPS = ['DRAFT', 'SUBMITTED_FOR_REVIEW', 'REVIEWED', 'APPROVED', 'PUBLISHED'] as const

// No local slugify any more — the server derives the slug once at creation and
// never regenerates it on a title edit, so published URLs stay stable.

interface EditorForm {
  titleAr: string
  titleEn: string
  claimBodyAr: string
  claimBodyEn: string
  responseBodyAr: string
  responseBodyEn: string
  categoryId: string
  verdictId: string
  sources: { labelAr: string; url: string; archivedUrl: string; isRightOfReply: boolean }[]
}

export function FactCheckEditorPage() {
  const { t, i18n } = useTranslation('dashboard')
  const isAr = i18n.language === 'ar'
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: existing, isLoading: isPending } = useStaffFactCheck(id ?? '')
  const { data: categories = [] } = useCategories()
  const { data: verdicts = [] } = useVerdicts()
  const createFactCheck = useCreateFactCheck()
  const updateFactCheck = useUpdateFactCheck()
  const transitionFactCheck = useTransitionFactCheck()

  const { register, control, handleSubmit } = useForm<EditorForm>({
    // The record arrives after the first render: `values` fills the form then,
    // and a background refresh doesn't overwrite what you are typing.
    values: existing
      ? {
          titleAr: existing.titleAr,
          titleEn: existing.titleEn,
          claimBodyAr: existing.claimBodyAr,
          claimBodyEn: existing.claimBodyEn,
          responseBodyAr: existing.responseBodyAr,
          responseBodyEn: existing.responseBodyEn,
          categoryId: existing.category?.id ?? '',
          verdictId: existing.verdict?.id ?? '',
          sources: existing.sources.map((s) => ({ labelAr: s.labelAr, url: s.url, archivedUrl: s.archivedUrl ?? '', isRightOfReply: s.isRightOfReply })),
        }
      : undefined,
    resetOptions: { keepDirtyValues: true },
    defaultValues: { sources: [{ labelAr: '', url: '', archivedUrl: '', isRightOfReply: false }] },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'sources' })

  const currentStepIndex = STEPS.indexOf((existing?.status as (typeof STEPS)[number]) ?? 'DRAFT')
  // While the record is still at the Draft step, the Response section is the
  // substantive work actually being authored right now, so it gets the gold
  // "in progress" rail. Once the record has moved past Draft, editing here
  // is no longer the active step, so nothing is accented.
  const isDraftStage = currentStepIndex === 0

  /**
   * Saves the draft, then moves it if a different status was requested.
   *
   * Three things the client deliberately does NOT send:
   *
   * - `isPublishable` / the authoring role. The server snapshots those at
   *   creation; a client-supplied value would be a way to lift the Trainee
   *   publication bar.
   * - `status`. Status changes go through the transition endpoint, which is the
   *   single place the publication bar and the publish/review permissions are
   *   enforced. Sending it on create/update would bypass both — and the API
   *   rejects it.
   * - `slug`, `author`, timestamps. All server-owned.
   */
  async function onSave(data: EditorForm, status: ContentStatus) {
    const payload = {
      titleAr: data.titleAr,
      titleEn: data.titleEn,
      claimBodyAr: data.claimBodyAr,
      claimBodyEn: data.claimBodyEn,
      responseBodyAr: data.responseBodyAr,
      responseBodyEn: data.responseBodyEn,
      categoryId: data.categoryId || undefined,
      verdictId: data.verdictId || undefined,
      sources: data.sources
        // Empty rows are the form's default state, not real sources.
        .filter((s) => s.url && s.labelAr)
        .map((s, i) => ({
          labelAr: s.labelAr,
          // The form collects one label; the API is bilingual. Mirroring is
          // honest here — better than silently storing an empty English label.
          labelEn: s.labelAr,
          url: s.url,
          archivedUrl: s.archivedUrl || undefined,
          isRightOfReply: s.isRightOfReply,
          order: i + 1,
        })),
    }

    const saved = existing
      ? await updateFactCheck.mutateAsync({ id: existing.id, data: payload })
      : await createFactCheck.mutateAsync(payload)

    if (status !== (existing?.status ?? 'DRAFT')) {
      await transitionFactCheck.mutateAsync({ id: saved.id, status })
    }

    navigate('/dashboard/fact-checks')
  }

  const isSaving =
    createFactCheck.isPending || updateFactCheck.isPending || transitionFactCheck.isPending

  if (isPending) {
    return (
      <div className="max-w-3xl space-y-6">
        <Skeleton className="h-9 w-64" />
        <FormSectionSkeleton fields={4} />
        <FormSectionSkeleton fields={3} />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit((data) => onSave(data, existing?.status ?? 'DRAFT'))} className="max-w-3xl space-y-6">
      {/* `main` in DashboardLayout.tsx is the scrolling ancestor (not the
          window), and the topbar lives outside it — so `top-0` here is what
          actually keeps this flush with the visible top of the scroll area
          while the long form scrolls underneath it, no `top-16` offset needed. */}
      <div className="sticky top-0 z-10 -mx-6 -mt-6 space-y-4 bg-background px-6 pt-6 pb-4">
        <PageHeader
          title={t('factCheckEditor.title')}
          actions={
            <div className="flex gap-2">
              <Button type="submit" variant="outline" disabled={isSaving}>
                {t('factCheckEditor.save')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isSaving}
                onClick={handleSubmit((data) => onSave(data, 'SUBMITTED_FOR_REVIEW'))}
              >
                {t('factCheckEditor.submitForReview')}
              </Button>
              <Button type="button" disabled={isSaving} onClick={handleSubmit((data) => onSave(data, 'PUBLISHED'))}>
                {t('factCheckEditor.publish')}
              </Button>
            </div>
          }
        />

        <Stepper steps={STEPS.map((s) => t(`contentStatus.${s}`))} currentIndex={currentStepIndex} />
      </div>

      <FormSection title={t('factCheckEditor.titleSection')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-md bg-muted/30 p-3">
            <Label htmlFor="fc-titleAr">{t('factCheckEditor.titleAr')}</Label>
            <Input id="fc-titleAr" dir="rtl" {...register('titleAr')} />
          </div>
          <div className="space-y-2 rounded-md bg-transparent p-3">
            <Label htmlFor="fc-titleEn">{t('factCheckEditor.titleEn')}</Label>
            <Input id="fc-titleEn" dir="ltr" {...register('titleEn')} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fc-category">{t('factCheckEditor.category')}</Label>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="fc-category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {isAr ? c.nameAr : c.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fc-verdict">{t('factCheckEditor.verdict')}</Label>
            <Controller
              control={control}
              name="verdictId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="fc-verdict" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {verdicts.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {isAr ? v.labelAr : v.labelEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>
      </FormSection>

      {/* Two visually distinct sections, not one freeform body — product.md */}
      <FormSection title={t('factCheckEditor.claimSection')}>
        <div className="space-y-2 rounded-md bg-muted/30 p-3">
          <Label htmlFor="fc-claimAr">{t('factCheckEditor.arabic')}</Label>
          <Controller
            control={control}
            name="claimBodyAr"
            render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} dir="rtl" placeholder="عربي" />}
          />
        </div>
        <div className="space-y-2 rounded-md bg-transparent p-3">
          <Label htmlFor="fc-claimEn">{t('factCheckEditor.english')}</Label>
          <Controller
            control={control}
            name="claimBodyEn"
            render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} dir="ltr" placeholder="English" />}
          />
        </div>
      </FormSection>

      <FormSection title={t('factCheckEditor.responseSection')} accent={isDraftStage}>
        <div className="space-y-2 rounded-md bg-muted/30 p-3">
          <Label htmlFor="fc-responseAr">{t('factCheckEditor.arabic')}</Label>
          <Controller
            control={control}
            name="responseBodyAr"
            render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} dir="rtl" placeholder="عربي" />}
          />
        </div>
        <div className="space-y-2 rounded-md bg-transparent p-3">
          <Label htmlFor="fc-responseEn">{t('factCheckEditor.english')}</Label>
          <Controller
            control={control}
            name="responseBodyEn"
            render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} dir="ltr" placeholder="English" />}
          />
        </div>
      </FormSection>

      <FormSection title={t('factCheckEditor.sources')}>
        <div className="space-y-4">
          {fields.map((field, index) => (
            <div key={field.id} className="space-y-2 rounded-md border border-border p-3">
              <Label htmlFor={`source-label-${index}`} className="sr-only">
                {t('factCheckEditor.sourceLabel')}
              </Label>
              <Input id={`source-label-${index}`} placeholder={t('factCheckEditor.sourceLabel')} {...register(`sources.${index}.labelAr`)} />
              <Label htmlFor={`source-url-${index}`} className="sr-only">
                {t('factCheckEditor.sourceUrl')}
              </Label>
              <Input id={`source-url-${index}`} type="url" placeholder={t('factCheckEditor.sourceUrl')} {...register(`sources.${index}.url`)} />
              <Label htmlFor={`source-archived-${index}`} className="sr-only">
                {t('factCheckEditor.archivedUrl')}
              </Label>
              <Input
                id={`source-archived-${index}`}
                type="url"
                placeholder={t('factCheckEditor.archivedUrl')}
                {...register(`sources.${index}.archivedUrl`)}
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Checkbox id={`row-${index}`} {...register(`sources.${index}.isRightOfReply`)} />
                  <Label htmlFor={`row-${index}`} className="font-normal">
                    {t('factCheckEditor.rightOfReply')}
                  </Label>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('factCheckEditor.removeSource', { number: index + 1 })}
                  onClick={() => remove(index)}
                >
                  <Trash2 aria-hidden className="size-4" />
                </Button>
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ labelAr: '', url: '', archivedUrl: '', isRightOfReply: false })}
          >
            <Plus aria-hidden className="me-2 size-4" />
            {t('factCheckEditor.addSource')}
          </Button>
        </div>
      </FormSection>
    </form>
  )
}
