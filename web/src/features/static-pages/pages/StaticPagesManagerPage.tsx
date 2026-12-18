import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { ExternalLink, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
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
import { useStaticPages } from '../hooks/useStaticPages'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { CONTENT_ICON_NAMES, resolveContentIcon } from '@/components/composite/iconMap'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { EmptyState } from '@/components/composite/EmptyState'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
import type { StaticPage, StaticPageLayout, StaticPageSection, StaticPageSectionVariant } from '@/types'

const { useUpdate } = createDevDataMutations<StaticPage>('static-pages', 'static-pages')

const LAYOUTS: StaticPageLayout[] = ['about', 'steps', 'cards', 'document']
const VARIANTS: StaticPageSectionVariant[] = ['default', 'highlight', 'quote']

interface PageFormValues {
  eyebrowAr: string
  eyebrowEn: string
  titleAr: string
  titleEn: string
  introAr: string
  introEn: string
  layout: StaticPageLayout
  icon: string
}

function newSectionId() {
  return `sec-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/**
 * One editor for all seven About-menu pages (About, Methodology, Guide,
 * Funding, Correction Policy, Privacy, Terms). Their copy used to be hardcoded
 * in the locale files, so changing a sentence needed a developer; it now lives
 * in the database (StaticPage/StaticPageSection) and is edited here.
 *
 * Master-detail rather than a separate route per page: there are exactly seven,
 * they're edited rarely, and keeping the list visible makes it obvious that
 * this one screen owns all of them.
 */
export function StaticPagesManagerPage() {
  const { t, i18n } = useTranslation(['admin', 'static'])
  const isAr = i18n.language === 'ar'

  const { data: pages = [], isPending } = useStaticPages()

  const updatePage = useUpdate()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = pages.find((p) => p.id === selectedId) ?? pages[0] ?? null

  // Sections are edited locally and saved with the page, so reordering and
  // multiple edits are one write rather than one per keystroke.
  const [sections, setSections] = useState<StaticPageSection[]>([])
  const [dirty, setDirty] = useState(false)
  const [sectionDialog, setSectionDialog] = useState<{ section: StaticPageSection; isNew: boolean } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<StaticPageSection | null>(null)

  const form = useForm<PageFormValues>({
    defaultValues: {
      eyebrowAr: '', eyebrowEn: '', titleAr: '', titleEn: '',
      introAr: '', introEn: '', layout: 'document', icon: 'FileText',
    },
  })

  // Resync whenever the selected page changes (or the underlying data reloads
  // after a save), discarding nothing the user is mid-edit on: `dirty` guards
  // that by only resetting when the selection itself moved.
  useEffect(() => {
    if (!selected) return
    form.reset({
      eyebrowAr: selected.eyebrowAr, eyebrowEn: selected.eyebrowEn,
      titleAr: selected.titleAr, titleEn: selected.titleEn,
      introAr: selected.introAr, introEn: selected.introEn,
      layout: selected.layout, icon: selected.icon,
    })
    setSections(selected.sections)
    setDirty(false)
    // Keyed on id only — re-running on every `selected` identity change would
    // wipe in-progress edits each time react-query refetched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  async function handleSave(values: PageFormValues) {
    if (!selected) return
    await updatePage.mutateAsync({
      id: selected.id,
      data: { ...values, sections, updatedAt: new Date().toISOString() },
    })
    setDirty(false)
  }

  function openNewSection() {
    setSectionDialog({
      section: {
        id: newSectionId(), icon: 'FileText', variant: 'default',
        titleAr: '', titleEn: '', bodyAr: '', bodyEn: '',
      },
      isNew: true,
    })
  }

  function commitSection(section: StaticPageSection, isNew: boolean) {
    setSections((prev) => (isNew ? [...prev, section] : prev.map((s) => (s.id === section.id ? section : s))))
    setDirty(true)
    setSectionDialog(null)
  }

  function confirmDeleteSection() {
    if (!deleteTarget) return
    setSections((prev) => prev.filter((s) => s.id !== deleteTarget.id))
    setDirty(true)
    setDeleteTarget(null)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = sections.findIndex((s) => s.id === active.id)
    const newIndex = sections.findIndex((s) => s.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    setSections(arrayMove(sections, oldIndex, newIndex))
    setDirty(true)
  }

  if (isPending) {
    return (
      <div>
        <PageHeader eyebrow={t('pages.eyebrow')} title={t('pages.title')} description={t('pages.description')} />
        <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="space-y-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
          <div className="min-w-0 space-y-6">
            <FormSectionSkeleton fields={4} />
            <FormSectionSkeleton fields={2} />
          </div>
        </div>
      </div>
    )
  }

  if (pages.length === 0) {
    return (
      <div>
        <PageHeader eyebrow={t('pages.eyebrow')} title={t('pages.title')} />
        <EmptyState title={t('pages.empty')} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow={t('pages.eyebrow')}
        title={t('pages.title')}
        description={t('pages.description')}
        actions={
          selected && (
            <>
              <Button variant="outline" size="sm" asChild>
                <a href={`/${selected.slug}`} target="_blank" rel="noreferrer">
                  <ExternalLink className="me-2 size-4" />
                  {t('pages.viewLive')}
                </a>
              </Button>
              <Button size="sm" disabled={updatePage.isPending} onClick={form.handleSubmit(handleSave)}>
                {updatePage.isPending ? t('common.saving', t('common.save')) : t('common.save')}
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* Page picker */}
        <nav aria-label={t('pages.title')} className="space-y-1">
          {pages.map((page) => {
            const Icon = resolveContentIcon(page.icon)
            const active = selected?.id === page.id
            return (
              <button
                key={page.id}
                type="button"
                onClick={() => setSelectedId(page.id)}
                aria-current={active ? 'true' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-start text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                  active
                    ? 'border-accent/40 bg-accent/8 font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:bg-muted'
                }`}
              >
                <Icon aria-hidden className={`size-4 shrink-0 ${active ? 'text-accent-text' : ''}`} />
                <span className="truncate">{isAr ? page.titleAr : page.titleEn}</span>
              </button>
            )
          })}
        </nav>

        {selected && (
          <div className="min-w-0 space-y-6">
            {dirty && (
              <p className="rounded-lg border border-accent/40 bg-accent/8 px-4 py-2.5 text-sm text-foreground">
                {t('pages.unsavedChanges')}
              </p>
            )}

            <FormSection title={t('pages.heroTitle')} description={t('pages.heroDescription')} accent>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('pages.fields.titleAr')} id="titleAr" dir="rtl" form={form} name="titleAr" onDirty={() => setDirty(true)} />
                <Field label={t('pages.fields.titleEn')} id="titleEn" dir="ltr" form={form} name="titleEn" onDirty={() => setDirty(true)} />
                <Field label={t('pages.fields.eyebrowAr')} id="eyebrowAr" dir="rtl" form={form} name="eyebrowAr" onDirty={() => setDirty(true)} />
                <Field label={t('pages.fields.eyebrowEn')} id="eyebrowEn" dir="ltr" form={form} name="eyebrowEn" onDirty={() => setDirty(true)} />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="introAr">{t('pages.fields.introAr')}</Label>
                  <Textarea id="introAr" dir="rtl" rows={3} {...form.register('introAr', { onChange: () => setDirty(true) })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="introEn">{t('pages.fields.introEn')}</Label>
                  <Textarea id="introEn" dir="ltr" rows={3} {...form.register('introEn', { onChange: () => setDirty(true) })} />
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="layout">{t('pages.fields.layout')}</Label>
                  <Select
                    value={form.watch('layout')}
                    onValueChange={(v) => { form.setValue('layout', v as StaticPageLayout); setDirty(true) }}
                  >
                    <SelectTrigger id="layout"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {LAYOUTS.map((l) => (
                        <SelectItem key={l} value={l}>{t(`pages.layouts.${l}`)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">{t(`pages.layoutHints.${form.watch('layout')}`)}</p>
                </div>
                <IconPicker
                  label={t('pages.fields.icon')}
                  value={form.watch('icon')}
                  onChange={(v) => { form.setValue('icon', v); setDirty(true) }}
                />
              </div>
            </FormSection>

            <FormSection
              title={t('pages.sectionsTitle')}
              description={t('pages.sectionsDescription')}
              actions={
                <Button type="button" variant="outline" size="sm" onClick={openNewSection}>
                  <Plus className="me-2 size-4" />
                  {t('pages.addSection')}
                </Button>
              }
            >
              {sections.length === 0 ? (
                <EmptyState title={t('pages.noSections')} />
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                    <ul className="space-y-2">
                      {sections.map((section, i) => (
                        <SortableSectionRow
                          key={section.id}
                          section={section}
                          index={i}
                          isAr={isAr}
                          dragLabel={t('pages.dragHandle')}
                          editLabel={t('common.edit')}
                          deleteLabel={t('common.delete')}
                          variantLabel={t(`pages.variants.${section.variant}`)}
                          onEdit={() => setSectionDialog({ section, isNew: false })}
                          onDelete={() => setDeleteTarget(section)}
                        />
                      ))}
                    </ul>
                  </SortableContext>
                </DndContext>
              )}
            </FormSection>
          </div>
        )}
      </div>

      {sectionDialog && (
        <SectionDialog
          key={sectionDialog.section.id}
          section={sectionDialog.section}
          isNew={sectionDialog.isNew}
          onCancel={() => setSectionDialog(null)}
          onSave={(s) => commitSection(s, sectionDialog.isNew)}
        />
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('pages.deleteSectionTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('pages.deleteSectionDescription', {
                name: deleteTarget ? (isAr ? deleteTarget.titleAr : deleteTarget.titleEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSection}>{t('common.delete')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ---------------------------------------------------------------- */

interface FieldProps {
  label: string
  id: string
  dir: 'rtl' | 'ltr'
  form: ReturnType<typeof useForm<PageFormValues>>
  name: keyof PageFormValues
  onDirty: () => void
}

function Field({ label, id, dir, form, name, onDirty }: FieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} dir={dir} {...form.register(name, { onChange: onDirty })} />
    </div>
  )
}

function IconPicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const Current = resolveContentIcon(value)
  return (
    <div className="space-y-2">
      <Label htmlFor="icon-picker">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="icon-picker">
          <span className="flex items-center gap-2">
            <Current aria-hidden className="size-4 text-accent-text" />
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent className="max-h-64">
          {CONTENT_ICON_NAMES.map((name) => {
            const Icon = resolveContentIcon(name)
            return (
              <SelectItem key={name} value={name}>
                <span className="flex items-center gap-2">
                  <Icon aria-hidden className="size-4" />
                  {name}
                </span>
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
    </div>
  )
}

interface SortableSectionRowProps {
  section: StaticPageSection
  index: number
  isAr: boolean
  dragLabel: string
  editLabel: string
  deleteLabel: string
  variantLabel: string
  onEdit: () => void
  onDelete: () => void
}

function SortableSectionRow({
  section, index, isAr, dragLabel, editLabel, deleteLabel, variantLabel, onEdit, onDelete,
}: SortableSectionRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })
  const Icon = resolveContentIcon(section.icon)
  const title = isAr ? section.titleAr : section.titleEn
  const body = isAr ? section.bodyAr : section.bodyEn

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className="flex items-start gap-3 rounded-lg border border-border bg-card p-3"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={dragLabel}
        className="mt-1 flex touch-none cursor-grab items-center text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical aria-hidden className="size-4" />
      </button>

      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/8 text-accent-text">
        <Icon aria-hidden className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading text-xs text-muted-foreground tabular-nums">
            {String(index + 1).padStart(2, '0')}
          </span>
          <p className="truncate text-sm font-medium text-foreground">{title || '—'}</p>
          {section.variant !== 'default' && <Badge variant="outline">{variantLabel}</Badge>}
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{body}</p>
      </div>

      <div className="flex shrink-0 gap-1">
        <Button type="button" variant="ghost" size="icon" aria-label={`${editLabel}: ${title}`} onClick={onEdit}>
          <Pencil aria-hidden className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={`${deleteLabel}: ${title}`} onClick={onDelete}>
          <Trash2 aria-hidden className="size-4" />
        </Button>
      </div>
    </li>
  )
}

interface SectionDialogProps {
  section: StaticPageSection
  isNew: boolean
  onCancel: () => void
  onSave: (section: StaticPageSection) => void
}

function SectionDialog({ section, isNew, onCancel, onSave }: SectionDialogProps) {
  const { t } = useTranslation('admin')
  const [draft, setDraft] = useState<StaticPageSection>(section)

  function set<K extends keyof StaticPageSection>(key: K, value: StaticPageSection[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? t('pages.addSection') : t('pages.editSection')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <IconPicker label={t('pages.fields.icon')} value={draft.icon} onChange={(v) => set('icon', v)} />
            <div className="space-y-2">
              <Label htmlFor="sec-variant">{t('pages.fields.variant')}</Label>
              <Select value={draft.variant} onValueChange={(v) => set('variant', v as StaticPageSectionVariant)}>
                <SelectTrigger id="sec-variant"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VARIANTS.map((v) => (
                    <SelectItem key={v} value={v}>{t(`pages.variants.${v}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sec-titleAr">{t('pages.fields.titleAr')}</Label>
              <Input id="sec-titleAr" dir="rtl" value={draft.titleAr} onChange={(e) => set('titleAr', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sec-titleEn">{t('pages.fields.titleEn')}</Label>
              <Input id="sec-titleEn" dir="ltr" value={draft.titleEn} onChange={(e) => set('titleEn', e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sec-bodyAr">{t('pages.fields.bodyAr')}</Label>
            <Textarea id="sec-bodyAr" dir="rtl" rows={5} value={draft.bodyAr} onChange={(e) => set('bodyAr', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sec-bodyEn">{t('pages.fields.bodyEn')}</Label>
            <Textarea id="sec-bodyEn" dir="ltr" rows={5} value={draft.bodyEn} onChange={(e) => set('bodyEn', e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>{t('common.cancel')}</Button>
          <Button type="button" onClick={() => onSave(draft)}>{t('common.save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
