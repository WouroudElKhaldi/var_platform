import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { mockFactChecks, mockCategories, mockVerdicts, mockUsers } from '@/mocks'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import type { AppUser, ContentStatus, FactCheck } from '@/types'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { RichTextEditor } from '@/components/composite/RichTextEditor'
import { Stepper } from '@/components/composite/Stepper'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const STEPS = ['DRAFT', 'SUBMITTED_FOR_REVIEW', 'REVIEWED', 'APPROVED', 'PUBLISHED'] as const

const { useCreate, useUpdate } = createDevDataMutations<FactCheck>('fact-checks', 'fact-checks')

function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'untitled'
  )
}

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
  const { user: sessionUser } = useCurrentUser()
  const existing = id ? mockFactChecks.find((fc) => fc.id === id) : undefined
  const createFactCheck = useCreate()
  const updateFactCheck = useUpdate()

  const { register, control, handleSubmit } = useForm<EditorForm>({
    defaultValues: existing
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
      : { sources: [{ labelAr: '', url: '', archivedUrl: '', isRightOfReply: false }] },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'sources' })

  const currentStepIndex = STEPS.indexOf((existing?.status as (typeof STEPS)[number]) ?? 'DRAFT')
  // While the record is still at the Draft step, the Response section is the
  // substantive work actually being authored right now, so it gets the gold
  // "in progress" rail. Once the record has moved past Draft, editing here
  // is no longer the active step, so nothing is accented.
  const isDraftStage = currentStepIndex === 0

  function onSave(data: EditorForm, status: ContentStatus) {
    const category = mockCategories.find((c) => c.id === data.categoryId) ?? null
    const verdict = mockVerdicts.find((v) => v.id === data.verdictId) ?? null
    const author: AppUser = existing?.author ?? (sessionUser as AppUser | undefined) ?? mockUsers[0]

    const payload: Partial<FactCheck> = {
      slug: existing?.slug ?? slugify(data.titleEn || data.titleAr),
      titleAr: data.titleAr,
      titleEn: data.titleEn,
      summaryAr: existing?.summaryAr ?? null,
      summaryEn: existing?.summaryEn ?? null,
      claimBodyAr: data.claimBodyAr,
      claimBodyEn: data.claimBodyEn,
      responseBodyAr: data.responseBodyAr,
      responseBodyEn: data.responseBodyEn,
      category,
      verdict,
      author,
      reviewer: existing?.reviewer ?? null,
      supervisor: existing?.supervisor ?? null,
      status,
      isPublishable: existing?.isPublishable ?? true,
      publishedAt: status === 'PUBLISHED' ? new Date().toISOString() : (existing?.publishedAt ?? null),
      viewCount: existing?.viewCount ?? 0,
      coverImageUrl: existing?.coverImageUrl ?? null,
      videoUrl: existing?.videoUrl ?? null,
      sources: data.sources.map((s, i) => ({
        id: existing?.sources[i]?.id ?? `src-${Date.now()}-${i}`,
        labelAr: s.labelAr,
        labelEn: s.labelAr,
        url: s.url,
        type: null,
        archivedUrl: s.archivedUrl || null,
        isRightOfReply: s.isRightOfReply,
        order: i + 1,
      })),
      tags: existing?.tags ?? [],
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const mutation = existing ? updateFactCheck.mutateAsync({ id: existing.id, data: payload }) : createFactCheck.mutateAsync(payload)
    mutation.then(() => navigate('/dashboard/fact-checks'))
  }

  const isSaving = createFactCheck.isPending || updateFactCheck.isPending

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
                    {mockCategories.map((c) => (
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
                    {mockVerdicts.map((v) => (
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
