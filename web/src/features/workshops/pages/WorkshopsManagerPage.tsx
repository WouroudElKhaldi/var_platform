import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { Plus, CalendarDays, Pencil, Trash2, ListChecks } from 'lucide-react'
import { useWorkshops } from '../hooks/useWorkshops'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
import type { EventFormat, WorkshopEvent } from '@/types'

const { useCreate, useUpdate, useDelete } = createDevDataMutations<WorkshopEvent>('workshops', 'workshops')

const FORMATS: EventFormat[] = ['ONSITE', 'ONLINE', 'HYBRID']

function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'untitled'
  )
}

// <input type="datetime-local"> needs "yyyy-MM-ddTHH:mm" in local time, not
// an ISO string — these two convert between that and the ISO strings the
// data model stores.
function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromLocalInput(local: string): string | null {
  if (!local) return null
  return new Date(local).toISOString()
}

interface WorkshopForm {
  titleAr: string
  titleEn: string
  descriptionAr: string
  descriptionEn: string
  format: EventFormat
  locationOrPlatformNote: string
  capacity: string
  registrationOpen: boolean
  registrationDeadline: string
  startsAt: string
  endsAt: string
}

function emptyForm(existing?: WorkshopEvent): WorkshopForm {
  if (!existing) {
    return {
      titleAr: '',
      titleEn: '',
      descriptionAr: '',
      descriptionEn: '',
      format: 'ONSITE',
      locationOrPlatformNote: '',
      capacity: '',
      registrationOpen: true,
      registrationDeadline: '',
      startsAt: '',
      endsAt: '',
    }
  }
  return {
    titleAr: existing.titleAr,
    titleEn: existing.titleEn,
    descriptionAr: existing.descriptionAr,
    descriptionEn: existing.descriptionEn,
    format: existing.format,
    locationOrPlatformNote: existing.locationOrPlatformNote ?? '',
    capacity: existing.capacity != null ? String(existing.capacity) : '',
    registrationOpen: existing.registrationOpen,
    registrationDeadline: toLocalInput(existing.registrationDeadline),
    startsAt: toLocalInput(existing.startsAt),
    endsAt: toLocalInput(existing.endsAt),
  }
}

export function WorkshopsManagerPage() {
  const { data: workshops = [], isPending } = useWorkshops()

  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const navigate = useNavigate()
  const createWorkshop = useCreate()
  const updateWorkshop = useUpdate()
  const deleteWorkshop = useDelete()

  const [editingWorkshop, setEditingWorkshop] = useState<WorkshopEvent | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<WorkshopEvent | null>(null)

  const { register, control, handleSubmit, reset } = useForm<WorkshopForm>({ defaultValues: emptyForm() })

  function openCreate() {
    setEditingWorkshop(null)
    reset(emptyForm())
    setIsFormOpen(true)
  }

  function openEdit(w: WorkshopEvent) {
    setEditingWorkshop(w)
    reset(emptyForm(w))
    setIsFormOpen(true)
  }

  function onSubmit(data: WorkshopForm) {
    const payload: Partial<WorkshopEvent> = {
      slug: editingWorkshop?.slug ?? slugify(data.titleEn || data.titleAr),
      titleAr: data.titleAr,
      titleEn: data.titleEn,
      descriptionAr: data.descriptionAr,
      descriptionEn: data.descriptionEn,
      format: data.format,
      locationOrPlatformNote: data.locationOrPlatformNote || null,
      capacity: data.capacity ? Number(data.capacity) : null,
      registeredCount: editingWorkshop?.registeredCount ?? 0,
      registrationOpen: data.registrationOpen,
      registrationDeadline: fromLocalInput(data.registrationDeadline),
      startsAt: fromLocalInput(data.startsAt) ?? new Date().toISOString(),
      endsAt: fromLocalInput(data.endsAt),
      coverImageUrl: editingWorkshop?.coverImageUrl ?? null,
      formFields: editingWorkshop?.formFields ?? [],
    }
    const mutation = editingWorkshop
      ? updateWorkshop.mutateAsync({ id: editingWorkshop.id, data: payload })
      : createWorkshop.mutateAsync(payload)
    mutation.then(() => setIsFormOpen(false))
  }

  const isSaving = createWorkshop.isPending || updateWorkshop.isPending

  const columns: DataTableColumn<WorkshopEvent>[] = [
    { header: t('workshopsManager.columns.title'), accessor: (w) => (isAr ? w.titleAr : w.titleEn) },
    { header: t('workshopsManager.columns.format'), accessor: (w) => <Badge variant="outline">{t(`workshopsManager.format.${w.format}`)}</Badge> },
    {
      header: t('workshopsManager.columns.date'),
      accessor: (w) => new Date(w.startsAt).toLocaleDateString(isAr ? 'ar' : 'en', { month: 'short', day: 'numeric', year: 'numeric' }),
    },
    {
      header: t('workshopsManager.columns.registrations'),
      accessor: (w) => (
        <span className="text-foreground">
          {w.registeredCount}
          {w.capacity != null && <span className="text-muted-foreground"> / {w.capacity}</span>}
        </span>
      ),
    },
    {
      header: t('workshopsManager.columns.status'),
      accessor: (w) => (
        <Badge className={w.registrationOpen ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}>
          {w.registrationOpen ? t('workshopsManager.registrationOpen') : t('workshopsManager.registrationClosed')}
        </Badge>
      ),
    },
    {
      header: t('common.actions'),
      accessor: (w) => (
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('workshopsManager.formBuilderLink')}
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/dashboard/workshops/${w.id}/form-builder`)
            }}
          >
            <ListChecks aria-hidden className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('common.edit')}
            onClick={(e) => {
              e.stopPropagation()
              openEdit(w)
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
              setPendingDelete(w)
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
        title={t('workshopsManager.title')}
        description={t('workshopsManager.description')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="me-2 size-4" />
            {t('common.add')}
          </Button>
        }
      />
      <DataTable
        caption={t('workshopsManager.title')}
        columns={columns}
        data={workshops}
        keyExtractor={(w) => w.id}
        onRowClick={(w) => navigate(`/dashboard/workshops/${w.id}/form-builder`)}
        emptyState={<EmptyState icon={CalendarDays} title={t('workshopsManager.empty')} />}
        loading={isPending}
      />

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingWorkshop ? t('workshopsManager.editTitle') : t('workshopsManager.addTitle')}</DialogTitle>
            <DialogDescription>{t('workshopsManager.formDescription')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="max-h-[70vh] space-y-4 overflow-y-auto px-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="wk-titleAr">{t('workshopsManager.titleAr')}</Label>
                <Input id="wk-titleAr" dir="rtl" {...register('titleAr')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wk-titleEn">{t('workshopsManager.titleEn')}</Label>
                <Input id="wk-titleEn" dir="ltr" {...register('titleEn')} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="wk-descAr">{t('workshopsManager.descriptionAr')}</Label>
                <Textarea id="wk-descAr" dir="rtl" {...register('descriptionAr')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wk-descEn">{t('workshopsManager.descriptionEn')}</Label>
                <Textarea id="wk-descEn" dir="ltr" {...register('descriptionEn')} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="wk-format">{t('workshopsManager.columns.format')}</Label>
                <Controller
                  control={control}
                  name="format"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="wk-format" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FORMATS.map((f) => (
                          <SelectItem key={f} value={f}>
                            {t(`workshopsManager.format.${f}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wk-location">{t('workshopsManager.locationOrPlatformNote')}</Label>
                <Input id="wk-location" {...register('locationOrPlatformNote')} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="wk-capacity">{t('workshopsManager.capacity')}</Label>
                <Input id="wk-capacity" type="number" min={0} {...register('capacity')} />
              </div>
              <div className="flex items-center gap-2 pt-6">
                <Controller
                  control={control}
                  name="registrationOpen"
                  render={({ field }) => <Switch id="wk-regOpen" checked={field.value} onCheckedChange={field.onChange} />}
                />
                <Label htmlFor="wk-regOpen" className="font-normal">
                  {t('workshopsManager.registrationOpen')}
                </Label>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="wk-startsAt">{t('workshopsManager.startsAt')}</Label>
                <Input id="wk-startsAt" type="datetime-local" {...register('startsAt')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wk-endsAt">{t('workshopsManager.endsAt')}</Label>
                <Input id="wk-endsAt" type="datetime-local" {...register('endsAt')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wk-deadline">{t('workshopsManager.registrationDeadline')}</Label>
              <Input id="wk-deadline" type="datetime-local" {...register('registrationDeadline')} />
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
            <AlertDialogTitle>{t('workshopsManager.deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('workshopsManager.deleteConfirmDescription', {
                title: pendingDelete ? (isAr ? pendingDelete.titleAr : pendingDelete.titleEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (pendingDelete) deleteWorkshop.mutate(pendingDelete.id)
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
