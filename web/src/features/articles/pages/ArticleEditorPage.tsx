import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { useCategories } from '@/features/taxonomy/hooks/useTaxonomy'
import {
  useCreateArticle,
  useStaffArticle,
  useTransitionArticle,
  useUpdateArticle,
  type ArticleInput,
} from '../hooks/useArticles'
import type { ArticleOrigin, ContentStatus } from '@/types'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'
import { RichTextEditor } from '@/components/composite/RichTextEditor'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'


const NONE_ORIGIN = 'NONE'


interface EditorForm {
  titleAr: string
  titleEn: string
  summaryAr: string
  summaryEn: string
  bodyAr: string
  bodyEn: string
  categoryId: string
  authorId: string
  coverImageUrl: string
  videoUrl: string
  originalNewsSummaryAr: string
  originalNewsSummaryEn: string
  originalNewsUrl: string
  originalNewsOrigin: ArticleOrigin | typeof NONE_ORIGIN
  originalNewsSubmittedByAr: string
  originalNewsSubmittedByEn: string
}

export function ArticleEditorPage() {
  const { t, i18n } = useTranslation('dashboard')
  const isAr = i18n.language === 'ar'
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: existing, isLoading: isPending } = useStaffArticle(id ?? '')
  const { data: categories = [] } = useCategories()
  const createArticle = useCreateArticle()
  const updateArticle = useUpdateArticle()
  const transitionArticle = useTransitionArticle()

  const { register, control, handleSubmit } = useForm<EditorForm>({
    // The record arrives after the first render: `values` fills the form then,
    // and a background refresh doesn't overwrite what you are typing.
    values: existing
      ? {
          titleAr: existing.titleAr,
          titleEn: existing.titleEn,
          summaryAr: existing.summaryAr ?? '',
          summaryEn: existing.summaryEn ?? '',
          bodyAr: existing.bodyAr,
          bodyEn: existing.bodyEn,
          categoryId: existing.category?.id ?? '',
          authorId: existing.author?.id ?? '',
          coverImageUrl: existing.coverImageUrl ?? '',
          videoUrl: existing.videoUrl ?? '',
          originalNewsSummaryAr: existing.originalNewsSummaryAr ?? '',
          originalNewsSummaryEn: existing.originalNewsSummaryEn ?? '',
          originalNewsUrl: existing.originalNewsUrl ?? '',
          originalNewsOrigin: existing.originalNewsOrigin ?? NONE_ORIGIN,
          originalNewsSubmittedByAr: existing.originalNewsSubmittedByAr ?? '',
          originalNewsSubmittedByEn: existing.originalNewsSubmittedByEn ?? '',
        }
      : undefined,
    resetOptions: { keepDirtyValues: true },
    defaultValues: {
          titleAr: '',
          titleEn: '',
          summaryAr: '',
          summaryEn: '',
          bodyAr: '',
          bodyEn: '',
          categoryId: '',
          authorId: '',
          coverImageUrl: '',
          videoUrl: '',
          originalNewsSummaryAr: '',
          originalNewsSummaryEn: '',
          originalNewsUrl: '',
          originalNewsOrigin: NONE_ORIGIN,
          originalNewsSubmittedByAr: '',
          originalNewsSubmittedByEn: '',
        },
  })

  /**
   * Saves, then moves the article if a different status was requested.
   *
   * `status`, `slug`, `author` and timestamps are all server-owned — status in
   * particular goes through the transition endpoint, which is where the publish
   * and review permissions are enforced.
   */
  async function onSave(data: EditorForm, status: ContentStatus) {
    const payload: ArticleInput = {
      titleAr: data.titleAr,
      titleEn: data.titleEn,
      summaryAr: data.summaryAr || undefined,
      summaryEn: data.summaryEn || undefined,
      bodyAr: data.bodyAr,
      bodyEn: data.bodyEn,
      categoryId: data.categoryId || undefined,
      coverImageUrl: data.coverImageUrl || undefined,
      videoUrl: data.videoUrl || undefined,
      originalNewsSummaryAr: data.originalNewsSummaryAr || undefined,
      originalNewsSummaryEn: data.originalNewsSummaryEn || undefined,
      originalNewsUrl: data.originalNewsUrl || undefined,
      originalNewsOrigin:
        data.originalNewsOrigin === NONE_ORIGIN ? undefined : data.originalNewsOrigin,
      originalNewsSubmittedByAr: data.originalNewsSubmittedByAr || undefined,
      originalNewsSubmittedByEn: data.originalNewsSubmittedByEn || undefined,
    }

    const saved = existing
      ? await updateArticle.mutateAsync({ id: existing.id, data: payload })
      : await createArticle.mutateAsync(payload)

    if (status !== (existing?.status ?? 'DRAFT')) {
      await transitionArticle.mutateAsync({ id: saved.id, status })
    }

    navigate('/dashboard/articles')
  }

  const isSaving = createArticle.isPending || updateArticle.isPending || transitionArticle.isPending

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
      <div className="sticky top-0 z-10 -mx-6 -mt-6 space-y-4 bg-background px-6 pt-6 pb-4">
        <PageHeader
          title={t('articleEditor.title')}
          actions={
            <div className="flex gap-2">
              <Button type="submit" variant="outline" disabled={isSaving}>
                {t('articleEditor.save')}
              </Button>
              <Button type="button" disabled={isSaving} onClick={handleSubmit((data) => onSave(data, 'PUBLISHED'))}>
                {t('articleEditor.publish')}
              </Button>
            </div>
          }
        />
      </div>

      <FormSection title={t('articleEditor.titleSection')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-md bg-muted/30 p-3">
            <Label htmlFor="art-titleAr">{t('articleEditor.titleAr')}</Label>
            <Input id="art-titleAr" dir="rtl" {...register('titleAr')} />
          </div>
          <div className="space-y-2 rounded-md bg-transparent p-3">
            <Label htmlFor="art-titleEn">{t('articleEditor.titleEn')}</Label>
            <Input id="art-titleEn" dir="ltr" {...register('titleEn')} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-md bg-muted/30 p-3">
            <Label htmlFor="art-summaryAr">{t('articleEditor.summaryAr')}</Label>
            <Textarea id="art-summaryAr" dir="rtl" {...register('summaryAr')} />
          </div>
          <div className="space-y-2 rounded-md bg-transparent p-3">
            <Label htmlFor="art-summaryEn">{t('articleEditor.summaryEn')}</Label>
            <Textarea id="art-summaryEn" dir="ltr" {...register('summaryEn')} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="art-category">{t('articleEditor.category')}</Label>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="art-category" className="w-full">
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
          {/* Author picker removed: the API attributes an article to whoever
              created it, and letting the client nominate a different author
              would misattribute editorial work — which, for a fact-checking
              outlet, is exactly the kind of provenance that has to be
              trustworthy. Reassignment, if it's ever needed, belongs behind a
              permission rather than in a free-choice dropdown. */}
          <div className="space-y-2">
            <Label>{t('articleEditor.author')}</Label>
            <p className="text-sm text-muted-foreground">
              {existing?.author?.name ?? t('articleEditor.authorIsYou', 'You')}
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="art-cover">{t('articleEditor.coverImageUrl')}</Label>
            <Input id="art-cover" type="url" {...register('coverImageUrl')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="art-video">{t('articleEditor.videoUrl')}</Label>
            <Input id="art-video" type="url" {...register('videoUrl')} />
          </div>
        </div>
      </FormSection>

      <FormSection title={t('articleEditor.bodySection')}>
        <div className="space-y-2 rounded-md bg-muted/30 p-3">
          <Label htmlFor="art-bodyAr">{t('articleEditor.arabic')}</Label>
          <Controller
            control={control}
            name="bodyAr"
            render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} dir="rtl" placeholder="عربي" />}
          />
        </div>
        <div className="space-y-2 rounded-md bg-transparent p-3">
          <Label htmlFor="art-bodyEn">{t('articleEditor.english')}</Label>
          <Controller
            control={control}
            name="bodyEn"
            render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} dir="ltr" placeholder="English" />}
          />
        </div>
      </FormSection>

      <FormSection title={t('articleEditor.originalNewsSection')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-md bg-muted/30 p-3">
            <Label htmlFor="art-onSummaryAr">{t('articleEditor.originalNewsSummaryAr')}</Label>
            <Textarea id="art-onSummaryAr" dir="rtl" {...register('originalNewsSummaryAr')} />
          </div>
          <div className="space-y-2 rounded-md bg-transparent p-3">
            <Label htmlFor="art-onSummaryEn">{t('articleEditor.originalNewsSummaryEn')}</Label>
            <Textarea id="art-onSummaryEn" dir="ltr" {...register('originalNewsSummaryEn')} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="art-onUrl">{t('articleEditor.originalNewsUrl')}</Label>
            <Input id="art-onUrl" type="url" {...register('originalNewsUrl')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="art-onOrigin">{t('articleEditor.originalNewsOrigin')}</Label>
            <Controller
              control={control}
              name="originalNewsOrigin"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="art-onOrigin" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_ORIGIN}>{t('articleEditor.originalNewsOriginNone')}</SelectItem>
                    <SelectItem value="SUBMISSION">{t('articleEditor.originalNewsOriginSubmission')}</SelectItem>
                    <SelectItem value="TEAM">{t('articleEditor.originalNewsOriginTeam')}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="art-submittedByAr">{t('articleEditor.originalNewsSubmittedByAr')}</Label>
            <Input id="art-submittedByAr" dir="rtl" {...register('originalNewsSubmittedByAr')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="art-submittedByEn">{t('articleEditor.originalNewsSubmittedByEn')}</Label>
            <Input id="art-submittedByEn" dir="ltr" {...register('originalNewsSubmittedByEn')} />
          </div>
        </div>
      </FormSection>
    </form>
  )
}
