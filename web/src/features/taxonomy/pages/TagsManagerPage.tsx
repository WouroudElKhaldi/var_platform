import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { Plus, Tag as TagIcon, Pencil, Trash2 } from 'lucide-react'
import { mockTags } from '@/mocks'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
import type { Tag } from '@/types'

const { useCreate, useUpdate, useDelete } = createDevDataMutations<Tag>('tags', 'tags')

interface TagFormValues {
  nameAr: string
  nameEn: string
  slug: string
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'untitled'
  )
}

export function TagsManagerPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'

  const { data: tags = [] } = useQuery<Tag[]>({
    queryKey: ['tags'],
    queryFn: async () => mockTags,
  })

  const createTag = useCreate()
  const updateTag = useUpdate()
  const deleteTag = useDelete()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Tag | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Tag | null>(null)

  const form = useForm<TagFormValues>({ defaultValues: { nameAr: '', nameEn: '', slug: '' } })

  function openCreate() {
    setEditing(null)
    form.reset({ nameAr: '', nameEn: '', slug: '' })
    setDialogOpen(true)
  }

  function openEdit(tag: Tag) {
    setEditing(tag)
    form.reset({ nameAr: tag.nameAr, nameEn: tag.nameEn, slug: tag.slug })
    setDialogOpen(true)
  }

  async function onSubmit(values: TagFormValues) {
    const payload: Partial<Tag> = {
      nameAr: values.nameAr,
      nameEn: values.nameEn,
      slug: values.slug.trim() || slugify(values.nameEn || values.nameAr),
    }
    if (editing) {
      await updateTag.mutateAsync({ id: editing.id, data: payload })
    } else {
      await createTag.mutateAsync(payload)
    }
    setDialogOpen(false)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    await deleteTag.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

  const isSaving = createTag.isPending || updateTag.isPending

  const columns: DataTableColumn<Tag>[] = [
    {
      header: t('tags.columns.name'),
      accessor: (tag) => (
        <span className="inline-flex items-center gap-2">
          <TagIcon aria-hidden className="size-3.5 text-muted-foreground" />
          {tag.nameAr} / {tag.nameEn}
        </span>
      ),
    },
    { header: t('tags.columns.slug'), accessor: (tag) => <Badge variant="outline">{tag.slug}</Badge> },
    {
      header: t('common.actions'),
      className: 'text-end',
      accessor: (tag) => {
        const displayName = isAr ? tag.nameAr : tag.nameEn
        return (
          <div className="flex justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${t('common.edit')}: ${displayName}`}
              onClick={() => openEdit(tag)}
            >
              <Pencil aria-hidden className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${t('common.delete')}: ${displayName}`}
              onClick={() => setDeleteTarget(tag)}
            >
              <Trash2 aria-hidden className="size-4" />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <div>
      <PageHeader
        eyebrow={t('taxonomy.eyebrow')}
        title={t('tags.title')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            {t('common.add')}
          </Button>
        }
      />
      <DataTable
        caption={t('tags.title')}
        columns={columns}
        data={tags}
        keyExtractor={(tag) => tag.id}
        emptyState={<EmptyState icon={TagIcon} title={t('tags.empty')} />}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{editing ? t('tags.editTitle') : t('tags.addTitle')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="tag-nameAr">{t('taxonomy.nameAr')}</Label>
              <Input id="tag-nameAr" dir="rtl" {...form.register('nameAr', { required: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tag-nameEn">{t('taxonomy.nameEn')}</Label>
              <Input id="tag-nameEn" dir="ltr" {...form.register('nameEn', { required: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tag-slug">{t('taxonomy.slug')}</Label>
              <Input id="tag-slug" dir="ltr" {...form.register('slug', { required: true })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isSaving}>
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('tags.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('tags.deleteDescription', {
                name: deleteTarget ? (isAr ? deleteTarget.nameAr : deleteTarget.nameEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} disabled={deleteTag.isPending}>
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
