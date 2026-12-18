import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import type { LucideIcon } from 'lucide-react'
import { Plus, FileText, Link as LinkIcon, Video, BookOpen, Pencil, Trash2 } from 'lucide-react'
import { useResources } from '../hooks/useResources'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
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
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import type { Resource } from '@/types'

type ResourceKind = 'file' | 'link' | 'video' | 'article'
type EditableKind = 'file' | 'link' | 'video'

function resourceKind(r: Resource): ResourceKind {
  if (r.fileUrl) return 'file'
  if (r.videoUrl) return 'video'
  if (r.externalUrl) return 'link'
  return 'article'
}

const KIND_ICONS: Record<ResourceKind, LucideIcon> = {
  file: FileText,
  link: LinkIcon,
  video: Video,
  article: BookOpen,
}

const { useCreate, useUpdate, useDelete } = createDevDataMutations<Resource>('resources', 'resources')

interface ResourceForm {
  titleAr: string
  titleEn: string
  descriptionAr: string
  descriptionEn: string
  category: string
  kind: EditableKind
  urlValue: string
}

function emptyForm(existing?: Resource): ResourceForm {
  if (!existing) {
    return { titleAr: '', titleEn: '', descriptionAr: '', descriptionEn: '', category: '', kind: 'file', urlValue: '' }
  }
  const kind = resourceKind(existing)
  const urlValue = existing.fileUrl ?? existing.videoUrl ?? existing.externalUrl ?? ''
  return {
    titleAr: existing.titleAr,
    titleEn: existing.titleEn,
    descriptionAr: existing.descriptionAr ?? '',
    descriptionEn: existing.descriptionEn ?? '',
    category: existing.category ?? '',
    kind: kind === 'article' ? 'link' : kind,
    urlValue,
  }
}

export function ResourcesManagerPage() {
  const { data: resources = [], isPending } = useResources()

  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const createResource = useCreate()
  const updateResource = useUpdate()
  const deleteResource = useDelete()

  const [editingResource, setEditingResource] = useState<Resource | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Resource | null>(null)

  const { register, control, handleSubmit, reset } = useForm<ResourceForm>({ defaultValues: emptyForm() })

  function openCreate() {
    setEditingResource(null)
    reset(emptyForm())
    setIsFormOpen(true)
  }

  function openEdit(r: Resource) {
    setEditingResource(r)
    reset(emptyForm(r))
    setIsFormOpen(true)
  }

  function onSubmit(data: ResourceForm) {
    const payload: Partial<Resource> = {
      titleAr: data.titleAr,
      titleEn: data.titleEn,
      descriptionAr: data.descriptionAr || null,
      descriptionEn: data.descriptionEn || null,
      category: data.category || null,
      fileUrl: data.kind === 'file' ? data.urlValue || null : null,
      externalUrl: data.kind === 'link' ? data.urlValue || null : null,
      videoUrl: data.kind === 'video' ? data.urlValue || null : null,
      createdAt: editingResource?.createdAt ?? new Date().toISOString(),
    }
    const mutation = editingResource
      ? updateResource.mutateAsync({ id: editingResource.id, data: payload })
      : createResource.mutateAsync(payload)
    mutation.then(() => setIsFormOpen(false))
  }

  const isSaving = createResource.isPending || updateResource.isPending

  const columns: DataTableColumn<Resource>[] = [
    { header: t('resourcesManager.columns.title'), accessor: (r) => (isAr ? r.titleAr : r.titleEn) },
    {
      header: t('resourcesManager.columns.type'),
      accessor: (r) => {
        const kind = resourceKind(r)
        const Icon = KIND_ICONS[kind]
        return (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Icon aria-hidden className="size-3.5" />
            {t(`resourcesManager.kind.${kind}`)}
          </span>
        )
      },
    },
    {
      header: t('resourcesManager.columns.category'),
      accessor: (r) => (r.category ? <Badge variant="outline">{r.category}</Badge> : '—'),
    },
    {
      header: t('common.actions'),
      accessor: (r) => (
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('common.edit')} onClick={() => openEdit(r)}>
            <Pencil aria-hidden className="size-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('common.delete')} onClick={() => setPendingDelete(r)}>
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t('resourcesManager.title')}
        description={t('resourcesManager.description')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            {t('common.add')}
          </Button>
        }
      />
      <DataTable
        caption={t('resourcesManager.title')}
        columns={columns}
        data={resources}
        keyExtractor={(r) => r.id}
        emptyState={<EmptyState icon={FileText} title={t('resourcesManager.empty')} />}
        loading={isPending}
      />

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingResource ? t('resourcesManager.editTitle') : t('resourcesManager.addTitle')}</DialogTitle>
            <DialogDescription>{t('resourcesManager.formDescription')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="max-h-[70vh] space-y-4 overflow-y-auto px-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="res-titleAr">{t('resourcesManager.titleAr')}</Label>
                <Input id="res-titleAr" dir="rtl" {...register('titleAr')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="res-titleEn">{t('resourcesManager.titleEn')}</Label>
                <Input id="res-titleEn" dir="ltr" {...register('titleEn')} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="res-descAr">{t('resourcesManager.descriptionAr')}</Label>
                <Textarea id="res-descAr" dir="rtl" {...register('descriptionAr')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="res-descEn">{t('resourcesManager.descriptionEn')}</Label>
                <Textarea id="res-descEn" dir="ltr" {...register('descriptionEn')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="res-category">{t('resourcesManager.category')}</Label>
              <Input id="res-category" {...register('category')} placeholder={t('resourcesManager.categoryPlaceholder')} />
            </div>
            <div className="space-y-2">
              <Label>{t('resourcesManager.linkType')}</Label>
              <Controller
                control={control}
                name="kind"
                render={({ field }) => (
                  <RadioGroup value={field.value} onValueChange={field.onChange} className="grid-flow-col gap-4">
                    <div className="flex items-center gap-2">
                      <RadioGroupItem id="kind-file" value="file" />
                      <Label htmlFor="kind-file" className="font-normal">
                        {t('resourcesManager.kind.file')}
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem id="kind-link" value="link" />
                      <Label htmlFor="kind-link" className="font-normal">
                        {t('resourcesManager.kind.link')}
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem id="kind-video" value="video" />
                      <Label htmlFor="kind-video" className="font-normal">
                        {t('resourcesManager.kind.video')}
                      </Label>
                    </div>
                  </RadioGroup>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="res-url">{t('resourcesManager.urlValue')}</Label>
              <Input id="res-url" type="url" {...register('urlValue')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isSaving}>
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('resourcesManager.deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('resourcesManager.deleteConfirmDescription', {
                title: pendingDelete ? (isAr ? pendingDelete.titleAr : pendingDelete.titleEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (pendingDelete) deleteResource.mutate(pendingDelete.id)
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
