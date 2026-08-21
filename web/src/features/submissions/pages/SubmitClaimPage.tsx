import { useTranslation } from 'react-i18next'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { CheckCircle2, Plus, X } from 'lucide-react'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import type { AppUser, Submission, SubmissionReportType } from '@/types'

const TYPES: SubmissionReportType[] = ['CLAIM', 'LINK', 'PHOTO', 'VIDEO', 'AI_IMAGE']

const { useCreate } = createDevDataMutations<Submission>('submissions', 'submissions')

interface SubmitForm {
  reportType: SubmissionReportType
  claimText: string
  linkUrl: string
  reasoning: string
  additionalLinks: { url: string }[]
}

// A real submission — this is the public-facing counterpart to the
// dashboard's Submission Inbox: what gets sent here is exactly what staff
// review there (see SubmissionDetailPage.tsx). More than a bare claim
// text box on purpose: the more context/links/reasoning a reporter gives
// up front, the less back-and-forth the review needs.
export function SubmitClaimPage() {
  const { t } = useTranslation('submissions')
  const { user: sessionUser } = useCurrentUser()
  const createSubmission = useCreate()

  const { register, control, handleSubmit, watch } = useForm<SubmitForm>({
    defaultValues: { reportType: 'CLAIM', claimText: '', linkUrl: '', reasoning: '', additionalLinks: [] },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'additionalLinks' })
  const reportType = watch('reportType')

  function onSubmit(data: SubmitForm) {
    const submitter: AppUser | null = (sessionUser as AppUser | undefined) ?? null
    const payload: Partial<Submission> = {
      reportType: data.reportType,
      status: 'NEW',
      priority: 'NORMAL',
      claimText: data.reportType === 'LINK' ? null : data.claimText || null,
      linkUrl: data.reportType === 'LINK' ? data.linkUrl : null,
      additionalLinks: data.additionalLinks.map((l) => l.url).filter(Boolean),
      reasoning: data.reasoning || null,
      submitter,
      createdByStaff: null,
      assignee: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    createSubmission.mutate(payload)
  }

  if (createSubmission.isSuccess) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
        <CheckCircle2 className="size-10 text-accent-text" />
        <h1 className="text-xl font-semibold text-foreground">{t('submitClaim.success')}</h1>
        <p className="text-muted-foreground">{t('submitClaim.successBody')}</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <PageHeader title={t('submitClaim.title')} description={t('submitClaim.description')} />

      <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
        <FormSection title={t('submitClaim.claimSection')}>
          <div className="space-y-2">
            <Label htmlFor="reportType">{t('submitClaim.type')}</Label>
            <Controller
              control={control}
              name="reportType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="reportType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPES.map((tp) => (
                      <SelectItem key={tp} value={tp}>
                        {t(`reportType.${tp}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          {reportType === 'LINK' ? (
            <div className="space-y-2">
              <Label htmlFor="linkUrl">{t('submitClaim.linkUrl')}</Label>
              <Input id="linkUrl" type="url" placeholder={t('submitClaim.linkPlaceholder')} {...register('linkUrl')} />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="claimText">{t('submitClaim.claimText')}</Label>
              <Textarea id="claimText" rows={4} {...register('claimText')} />
            </div>
          )}

          {(reportType === 'PHOTO' || reportType === 'VIDEO' || reportType === 'AI_IMAGE') && (
            <div className="space-y-2">
              <Label htmlFor="file">{t('submitClaim.attachFile')}</Label>
              <Input id="file" type="file" />
            </div>
          )}
        </FormSection>

        <FormSection title={t('submitClaim.detailsSection')} accent>
          <div className="space-y-2">
            <Label htmlFor="reasoning">{t('submitClaim.reasoning')}</Label>
            <Textarea id="reasoning" rows={3} placeholder={t('submitClaim.reasoningPlaceholder')} {...register('reasoning')} />
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <Label>{t('submitClaim.additionalLinks')}</Label>
            </div>
            <p className="text-xs text-muted-foreground">{t('submitClaim.additionalLinksHint')}</p>
            <div className="space-y-2">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2">
                  <Input
                    type="url"
                    placeholder={t('submitClaim.linkPlaceholder')}
                    {...register(`additionalLinks.${index}.url`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t('submitClaim.removeLink')}
                    onClick={() => remove(index)}
                  >
                    <X aria-hidden className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => append({ url: '' })}>
              <Plus aria-hidden className="me-2 size-4" />
              {t('submitClaim.addLink')}
            </Button>
          </div>
        </FormSection>

        {createSubmission.isError && <p className="text-sm text-destructive">{t('submitClaim.error')}</p>}

        <Button type="submit" disabled={createSubmission.isPending}>
          {createSubmission.isPending ? t('submitClaim.submitting') : t('submitClaim.submit')}
        </Button>
      </form>
    </div>
  )
}
