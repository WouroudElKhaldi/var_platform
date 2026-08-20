import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { Plus, FolderTree, GripVertical, Pencil, Trash2 } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { mockCategories } from '@/mocks'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { PageHeader } from '@/components/composite/PageHeader'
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Category } from '@/types'

const { useCreate, useUpdate, useDelete, useReorder } = createDevDataMutations<Category>('categories', 'categories')

interface CategoryFormValues {
  nameAr: string
  nameEn: string
  slug: string
  order: number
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

export function CategoriesManagerPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => [...mockCategories].sort((a, b) => a.order - b.order),
  })

  // Local mirror so drag reordering feels instant, resynced whenever the
  // underlying query data changes (after create/update/delete/reorder).
  const [items, setItems] = useState<Category[]>(categories)
  useEffect(() => setItems(categories), [categories])

  const createCategory = useCreate()
  const updateCategory = useUpdate()
  const deleteCategory = useDelete()
  const reorderCategories = useReorder()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  const form = useForm<CategoryFormValues>({ defaultValues: { nameAr: '', nameEn: '', slug: '', order: 1 } })

  function openCreate() {
    setEditing(null)
    form.reset({ nameAr: '', nameEn: '', slug: '', order: items.length + 1 })
    setDialogOpen(true)
  }

  function openEdit(category: Category) {
    setEditing(category)
    form.reset({ nameAr: category.nameAr, nameEn: category.nameEn, slug: category.slug, order: category.order })
    setDialogOpen(true)
  }

  async function onSubmit(values: CategoryFormValues) {
    const payload: Partial<Category> = {
      nameAr: values.nameAr,
      nameEn: values.nameEn,
      slug: values.slug.trim() || slugify(values.nameEn || values.nameAr),
      order: Number(values.order),
    }
    if (editing) {
      await updateCategory.mutateAsync({ id: editing.id, data: payload })
    } else {
      await createCategory.mutateAsync(payload)
    }
    setDialogOpen(false)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    await deleteCategory.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((c) => c.id === active.id)
    const newIndex = items.findIndex((c) => c.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(items, oldIndex, newIndex)
    setItems(reordered)
    await reorderCategories.mutateAsync(reordered.map((c) => c.id))
    // The reorder endpoint only rewrites file position, not the `order`
    // field itself, so bring the field in line with the new positions.
    await Promise.all(
      reordered
        .map((c, index) => ({ id: c.id, from: c.order, to: index + 1 }))
        .filter(({ from, to }) => from !== to)
        .map(({ id, to }) => updateCategory.mutateAsync({ id, data: { order: to } })),
    )
  }

  const isSaving = createCategory.isPending || updateCategory.isPending

  return (
    <div>
      <PageHeader
        eyebrow={t('taxonomy.eyebrow')}
        title={t('topics.title')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            {t('common.add')}
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={FolderTree} title={t('topics.empty')} />
      ) : (
        <div className="max-h-[70vh] overflow-auto rounded-lg border border-border bg-card">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <Table>
              <caption className="sr-only">{t('topics.title')}</caption>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead scope="col" className="w-8" />
                  <TableHead scope="col">{t('topics.columns.name')}</TableHead>
                  <TableHead scope="col">{t('topics.columns.slug')}</TableHead>
                  <TableHead scope="col">{t('topics.columns.order')}</TableHead>
                  <TableHead scope="col" className="text-end">
                    {t('common.actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <SortableContext items={items.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                  {items.map((category) => (
                    <SortableCategoryRow
                      key={category.id}
                      category={category}
                      isAr={isAr}
                      dragLabel={t('taxonomy.dragHandle')}
                      editLabel={t('common.edit')}
                      deleteLabel={t('common.delete')}
                      onEdit={() => openEdit(category)}
                      onDelete={() => setDeleteTarget(category)}
                    />
                  ))}
                </SortableContext>
              </TableBody>
            </Table>
          </DndContext>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{editing ? t('topics.editTitle') : t('topics.addTitle')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="cat-nameAr">{t('taxonomy.nameAr')}</Label>
              <Input id="cat-nameAr" dir="rtl" {...form.register('nameAr', { required: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-nameEn">{t('taxonomy.nameEn')}</Label>
              <Input id="cat-nameEn" dir="ltr" {...form.register('nameEn', { required: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-slug">{t('taxonomy.slug')}</Label>
              <Input id="cat-slug" dir="ltr" {...form.register('slug', { required: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-order">{t('taxonomy.order')}</Label>
              <Input id="cat-order" type="number" min={1} {...form.register('order', { valueAsNumber: true, required: true })} />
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
            <AlertDialogTitle>{t('topics.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('topics.deleteDescription', {
                name: deleteTarget ? (isAr ? deleteTarget.nameAr : deleteTarget.nameEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} disabled={deleteCategory.isPending}>
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface SortableCategoryRowProps {
  category: Category
  isAr: boolean
  dragLabel: string
  editLabel: string
  deleteLabel: string
  onEdit: () => void
  onDelete: () => void
}

function SortableCategoryRow({ category, isAr, dragLabel, editLabel, deleteLabel, onEdit, onDelete }: SortableCategoryRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: category.id })
  const displayName = isAr ? category.nameAr : category.nameEn

  return (
    <tr
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className="border-b border-border odd:bg-transparent even:bg-muted/30 transition-colors hover:bg-primary/5"
    >
      <TableCell>
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={dragLabel}
          className="flex touch-none cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
        >
          <GripVertical aria-hidden className="size-4" />
        </button>
      </TableCell>
      <TableCell>
        {category.nameAr} / {category.nameEn}
      </TableCell>
      <TableCell>
        <Badge variant="outline">{category.slug}</Badge>
      </TableCell>
      <TableCell>{category.order}</TableCell>
      <TableCell className="text-end">
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="icon" aria-label={`${editLabel}: ${displayName}`} onClick={onEdit}>
            <Pencil aria-hidden className="size-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label={`${deleteLabel}: ${displayName}`} onClick={onDelete}>
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
      </TableCell>
    </tr>
  )
}
