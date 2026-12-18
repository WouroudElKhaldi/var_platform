import { useTranslation } from 'react-i18next'
import { MessageSquare, Trash2 } from 'lucide-react'
import { useCommentModerationQueue } from '@/features/community/hooks/useCommunity'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { PageHeader } from '@/components/composite/PageHeader'
import { StatCard } from '@/components/composite/StatCard'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { StatCardRowSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { commentStatusColor } from '@/lib/badge-colors'
import type { Comment } from '@/types'

const { useUpdate, useDelete } = createDevDataMutations<Comment>('comments', 'comments')

export function CommentModerationPage() {
  const { data: page, isPending } = useCommentModerationQueue()
  const comments = page?.items ?? []

  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const pendingCount = comments.filter((c) => c.status === 'PENDING').length


  const updateComment = useUpdate()
  const deleteComment = useDelete()

  // The moderation endpoint nests each comment's fact-check, so the title comes
  // with the row — no second lookup, and no separate fetch of every fact-check
  // just to resolve titles.
  function factCheckTitle(comment: Comment & { factCheck?: { titleAr: string; titleEn: string } }) {
    const fc = comment.factCheck
    return fc ? (isAr ? fc.titleAr : fc.titleEn) : '—'
  }

  const columns: DataTableColumn<Comment>[] = [
    { header: t('commentModeration.columns.body'), accessor: (c) => <span className="line-clamp-1 max-w-xs">{c.body}</span> },
    { header: t('commentModeration.columns.author'), accessor: (c) => c.user.name },
    { header: t('commentModeration.columns.factCheck'), accessor: (c) => <span className="line-clamp-1 max-w-xs">{factCheckTitle(c)}</span> },
    {
      header: t('commentModeration.columns.status'),
      accessor: (c) => <Badge className={commentStatusColor[c.status]}>{t(`commentModeration.status.${c.status}`)}</Badge>,
    },
    {
      header: t('common.actions'),
      accessor: (c) => (
        <div className="flex items-center gap-2">
          {c.status === 'PENDING' && (
            <>
              <Button size="sm" variant="outline" onClick={() => updateComment.mutateAsync({ id: c.id, data: { status: 'APPROVED' } })}>
                {t('commentModeration.approve')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => updateComment.mutateAsync({ id: c.id, data: { status: 'HIDDEN' } })}>
                {t('commentModeration.hide')}
              </Button>
            </>
          )}
          {c.status === 'APPROVED' && (
            <Button size="sm" variant="ghost" onClick={() => updateComment.mutateAsync({ id: c.id, data: { status: 'HIDDEN' } })}>
              {t('commentModeration.hide')}
            </Button>
          )}
          {c.status === 'HIDDEN' && (
            <Button size="sm" variant="outline" onClick={() => updateComment.mutateAsync({ id: c.id, data: { status: 'APPROVED' } })}>
              {t('commentModeration.approve')}
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label={t('commentModeration.remove')}>
                <Trash2 aria-hidden className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('commentModeration.removeConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>{t('commentModeration.removeConfirmDescription')}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('team.cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteComment.mutateAsync(c.id)}>{t('common.delete')}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={t('commentModeration.title')} description={t('commentModeration.description')} />

      {isPending ? (
        <StatCardRowSkeleton count={1} className="sm:grid-cols-2 lg:grid-cols-4" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t('commentModeration.pending')}
            value={pendingCount}
            icon={MessageSquare}
            tone={pendingCount > 0 ? 'attention' : 'neutral'}
          />
        </div>
      )}

      <DataTable
        caption={t('commentModeration.title')}
        columns={columns}
        data={comments}
        keyExtractor={(c) => c.id}
        emptyState={<EmptyState icon={MessageSquare} title={t('commentModeration.empty')} />}
        loading={isPending}
      />
    </div>
  )
}
