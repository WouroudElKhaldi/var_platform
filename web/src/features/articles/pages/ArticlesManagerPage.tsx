import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Plus, Newspaper, Pencil, Trash2 } from 'lucide-react'
import { useStaffArticles } from '../hooks/useArticles'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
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
} from '@/components/ui/alert-dialog'
import { contentStatusColor } from '@/lib/badge-colors'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import type { Article } from '@/types'

const { useDelete } = createDevDataMutations<Article>('articles', 'articles')

export function ArticlesManagerPage() {
  const { data: page, isPending } = useStaffArticles()
  const articles = page?.items ?? []

  const { t, i18n } = useTranslation(['admin', 'dashboard'])
  const isAr = i18n.language === 'ar'
  const navigate = useNavigate()
  const deleteArticle = useDelete()
  const [pendingDelete, setPendingDelete] = useState<Article | null>(null)

  const columns: DataTableColumn<Article>[] = [
    { header: t('articlesManager.columns.title'), accessor: (a) => (isAr ? a.titleAr : a.titleEn) },
    {
      header: t('articlesManager.columns.status'),
      accessor: (a) => <Badge className={contentStatusColor[a.status]}>{t(`dashboard:contentStatus.${a.status}`)}</Badge>,
    },
    {
      header: t('articlesManager.columns.category'),
      accessor: (a) => (a.category ? <Badge variant="outline">{isAr ? a.category.nameAr : a.category.nameEn}</Badge> : '—'),
    },
    { header: t('articlesManager.columns.author'), accessor: (a) => a.author.name },
    {
      header: t('articlesManager.columns.origin'),
      accessor: (a) =>
        a.originalNewsOrigin ? (
          <Badge variant="outline">
            {a.originalNewsOrigin === 'SUBMISSION' ? t('articlesManager.originSubmission') : t('articlesManager.originTeam')}
          </Badge>
        ) : (
          '—'
        ),
    },
    {
      header: t('common.actions'),
      accessor: (a) => (
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('common.edit')}
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/dashboard/articles/${a.id}`)
            }}
          >
            <Pencil aria-hidden className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('common.delete')}
            onClick={(e) => {
              e.stopPropagation()
              setPendingDelete(a)
            }}
          >
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('articlesManager.title')}
        description={t('articlesManager.description')}
        actions={
          <Button size="sm" onClick={() => navigate('/dashboard/articles/new')}>
            <Plus className="me-2 size-4" />
            {t('common.add')}
          </Button>
        }
      />
      <DataTable
        caption={t('articlesManager.title')}
        columns={columns}
        data={articles}
        keyExtractor={(a) => a.id}
        onRowClick={(a) => navigate(`/dashboard/articles/${a.id}`)}
        emptyState={<EmptyState icon={Newspaper} title={t('articlesManager.empty')} />}
        loading={isPending}
      />

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('articlesManager.deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('articlesManager.deleteConfirmDescription', {
                title: pendingDelete ? (isAr ? pendingDelete.titleAr : pendingDelete.titleEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (pendingDelete) deleteArticle.mutate(pendingDelete.id)
                setPendingDelete(null)
              }}
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
