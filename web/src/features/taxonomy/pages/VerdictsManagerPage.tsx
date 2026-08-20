import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { Plus, ShieldCheck, GripVertical, Pencil, Trash2 } from 'lucide-react'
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
import { mockVerdicts } from '@/mocks'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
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
import type { Verdict } from '@/types'

const { useCreate, useUpdate, useDelete, useReorder } = createDevDataMutations<Verdict>('verdicts', 'verdicts')

const DEFAULT_COLOR = '#6b7280'

interface VerdictFormValues {
  labelAr: string
  labelEn: string
  color: string
  order: number
}

function isValidHexColor(value: string) {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
}

export function VerdictsManagerPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'

  const { data: verdicts = [] } = useQuery<Verdict[]>({
    queryKey: ['verdicts'],
    queryFn: async () => [...mockVerdicts].sort((a, b) => a.order - b.order),
  })

  const [items, setItems] = useState<Verdict[]>(verdicts)
  useEffect(() => setItems(verdicts), [verdicts])

  const createVerdict = useCreate()
  const updateVerdict = useUpdate()
  const deleteVerdict = useDelete()
  const reorderVerdicts = useReorder()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Verdict | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Verdict | null>(null)

  const form = useForm<VerdictFormValues>({ defaultValues: { labelAr: '', labelEn: '', color: DEFAULT_COLOR, order: 1 } })
  const colorValue = form.watch('color')

  function openCreate() {
    setEditing(null)
    form.reset({ labelAr: '', labelEn: '', color: DEFAULT_COLOR, order: items.length + 1 })
    setDialogOpen(true)
  }

  function openEdit(verdict: Verdict) {
    setEditing(verdict)
    form.reset({ labelAr: verdict.labelAr, labelEn: verdict.labelEn, color: verdict.color, order: verdict.order })
    setDialogOpen(true)
  }

  async function onSubmit(values: VerdictFormValues) {
    const payload: Partial<Verdict> = {
      labelAr: values.labelAr,
      labelEn: values.labelEn,
      color: isValidHexColor(values.color) ? values.color : DEFAULT_COLOR,
      order: Number(values.order),
    }
    if (editing) {
      await updateVerdict.mutateAsync({ id: editing.id, data: payload })
    } else {
      await createVerdict.mutateAsync(payload)
    }
    setDialogOpen(false)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    await deleteVerdict.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((v) => v.id === active.id)
    const newIndex = items.findIndex((v) => v.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(items, oldIndex, newIndex)
    setItems(reordered)
    await reorderVerdicts.mutateAsync(reordered.map((v) => v.id))
    await Promise.all(
      reordered
        .map((v, index) => ({ id: v.id, from: v.order, to: index + 1 }))
        .filter(({ from, to }) => from !== to)
        .map(({ id, to }) => updateVerdict.mutateAsync({ id, data: { order: to } })),
    )
  }

  const isSaving = createVerdict.isPending || updateVerdict.isPending

  return (
    <div>
      <PageHeader
        eyebrow={t('taxonomy.eyebrow')}
        title={t('verdicts.title')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            {t('common.add')}
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={ShieldCheck} title={t('verdicts.empty')} />
      ) : (
        <div className="max-h-[70vh] overflow-auto rounded-lg border border-border bg-card">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <Table>
              <caption className="sr-only">{t('verdicts.title')}</caption>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead scope="col" className="w-8" />
                  <TableHead scope="col">{t('verdicts.columns.label')}</TableHead>
                  <TableHead scope="col">{t('verdicts.columns.color')}</TableHead>
                  <TableHead scope="col">{t('verdicts.columns.order')}</TableHead>
                  <TableHead scope="col" className="text-end">
                    {t('common.actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <SortableContext items={items.map((v) => v.id)} strategy={verticalListSortingStrategy}>
                  {items.map((verdict) => (
                    <SortableVerdictRow
                      key={verdict.id}
                      verdict={verdict}
                      isAr={isAr}
                      dragLabel={t('taxonomy.dragHandle')}
                      editLabel={t('common.edit')}
                      deleteLabel={t('common.delete')}
                      onEdit={() => openEdit(verdict)}
                      onDelete={() => setDeleteTarget(verdict)}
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
              <DialogTitle>{editing ? t('verdicts.editTitle') : t('verdicts.addTitle')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="verdict-labelAr">{t('taxonomy.labelAr')}</Label>
              <Input id="verdict-labelAr" dir="rtl" {...form.register('labelAr', { required: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="verdict-labelEn">{t('taxonomy.labelEn')}</Label>
              <Input id="verdict-labelEn" dir="ltr" {...form.register('labelEn', { required: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="verdict-color">{t('taxonomy.color')}</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t('taxonomy.color')}
                  value={isValidHexColor(colorValue) ? colorValue : DEFAULT_COLOR}
                  onChange={(e) => form.setValue('color', e.target.value)}
                  className="h-8 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                />
                <Input id="verdict-color" dir="ltr" className="font-mono" {...form.register('color', { required: true })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="verdict-order">{t('taxonomy.order')}</Label>
              <Input id="verdict-order" type="number" min={1} {...form.register('order', { valueAsNumber: true, required: true })} />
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
            <AlertDialogTitle>{t('verdicts.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('verdicts.deleteDescription', {
                name: deleteTarget ? (isAr ? deleteTarget.labelAr : deleteTarget.labelEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} disabled={deleteVerdict.isPending}>
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface SortableVerdictRowProps {
  verdict: Verdict
  isAr: boolean
  dragLabel: string
  editLabel: string
  deleteLabel: string
  onEdit: () => void
  onDelete: () => void
}

function SortableVerdictRow({ verdict, isAr, dragLabel, editLabel, deleteLabel, onEdit, onDelete }: SortableVerdictRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: verdict.id })
  const displayName = isAr ? verdict.labelAr : verdict.labelEn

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
        <span
          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
          style={{ backgroundColor: verdict.color }}
        >
          {verdict.labelAr} / {verdict.labelEn}
        </span>
      </TableCell>
      <TableCell>
        <span className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
          <span aria-hidden className="size-3 rounded-full border border-border" style={{ backgroundColor: verdict.color }} />
          {verdict.color}
        </span>
      </TableCell>
      <TableCell>{verdict.order}</TableCell>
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
