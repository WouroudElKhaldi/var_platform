import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useSubmission } from '../hooks/useSubmissions'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { FormSection } from '@/components/composite/FormSection'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { submissionPriorityColor, submissionStatusColor } from '@/lib/badge-colors'
import { formatRelativeTime, getInitials } from '@/lib/utils'

export function SubmissionDetailPage() {
  const { t, i18n } = useTranslation('dashboard')
  const isAr = i18n.language === 'ar'
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const { data, isPending } = useSubmission(id)
  const [note, setNote] = useState('')
  const [notes, setNotes] = useState(data?.notes ?? [])

  if (isPending) {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
        </div>
        <FormSectionSkeleton fields={3} />
        <FormSectionSkeleton fields={2} />
        <FormSectionSkeleton fields={1} />
      </div>
    )
  }

  if (!data?.submission) {
    return <EmptyState title={t('submissionDetail.notFound')} />
  }
  const { submission } = data

  function addNote() {
    if (!note.trim()) return
    setNotes((prev) => [
      ...prev,
      {
        id: `local-${prev.length}`,
        submissionId: submission!.id,
        author: { id: 'me', name: t('submissionDetail.you'), email: '', image: null, localePreference: isAr ? 'ar' : 'en' },
        body: note,
        createdAt: new Date().toISOString(),
      },
    ])
    setNote('')
  }

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title={t('submissionDetail.title')}
        actions={
          <Button
            onClick={() => navigate('/dashboard/fact-checks/new', { state: { submissionId: submission.id } })}
          >
            {t('submissionDetail.convertToDraft')}
          </Button>
        }
      />

      <FormSection title={t('submissionDetail.claimDetails')}>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{submission.reportType}</Badge>
          <Badge className={submissionStatusColor[submission.status]}>
            {t(`submissionStatus.${submission.status}`)}
          </Badge>
          <Badge className={submissionPriorityColor[submission.priority]}>
            {t(`submissionPriority.${submission.priority}`)}
          </Badge>
        </div>
        <p className="text-foreground">{submission.claimText ?? submission.linkUrl}</p>

        {submission.reasoning && (
          <div className="rounded-md border-s-4 border-s-accent bg-muted/30 p-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t('submissionDetail.reasoning')}
            </p>
            <p className="mt-1 text-sm text-foreground">{submission.reasoning}</p>
          </div>
        )}

        <div>
          <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t('submissionDetail.additionalLinks')}
          </p>
          {submission.additionalLinks.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('submissionDetail.noAdditionalLinks')}</p>
          ) : (
            <ul className="space-y-1.5">
              {submission.additionalLinks.map((url) => (
                <li key={url}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-accent-text hover:underline"
                  >
                    <ExternalLink aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">{url}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </FormSection>

      <FormSection title={t('submissionDetail.submitterInfo')}>
        <p className="text-sm text-foreground">
          {submission.submitter?.name ?? submission.createdByStaff?.name ?? '—'}
        </p>
        <p className="text-sm text-muted-foreground">{submission.submitter?.email ?? submission.createdByStaff?.email}</p>
      </FormSection>

      <FormSection title={t('submissionDetail.internalNotes')}>
        {notes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('submissionDetail.noNotes')}</p>
        ) : (
          <ul>
            {notes.map((n, i) => (
              <li key={n.id} className="flex gap-3 pb-4 last:pb-0">
                <div className="flex flex-col items-center">
                  <Avatar size="sm" className="shrink-0">
                    <AvatarFallback>{getInitials(n.author.name)}</AvatarFallback>
                  </Avatar>
                  {i < notes.length - 1 && <div className="mt-1 w-px flex-1 bg-border" />}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex items-baseline gap-2">
                    <p className="font-medium text-foreground">{n.author.name}</p>
                    <p className="text-xs text-muted-foreground">{formatRelativeTime(n.createdAt, isAr ? 'ar' : 'en')}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">{n.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <Label htmlFor="new-note" className="sr-only">
            {t('submissionDetail.newNoteLabel')}
          </Label>
          <Textarea id="new-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="flex-1" />
          <Button variant="secondary" onClick={addNote}>
            {t('submissionDetail.addNote')}
          </Button>
        </div>
      </FormSection>
    </div>
  )
}
