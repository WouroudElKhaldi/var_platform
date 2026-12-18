import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  Plus,
  Trash2,
  Type,
  AlignLeft,
  Mail as MailIcon,
  Phone,
  ChevronDownSquare,
  ListChecks,
  CircleDot,
  Calendar,
  Paperclip,
  ChevronUp,
  ChevronDown,
} from 'lucide-react'
import { useSetWorkshopFormFields, useStaffWorkshop } from '../hooks/useWorkshops'
import { PageHeader } from '@/components/composite/PageHeader'
import { FormSection } from '@/components/composite/FormSection'
import { FormSectionSkeleton } from '@/components/composite/skeletons'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { EventFieldType, EventFormField, WorkshopEvent } from '@/types'

const FIELD_TYPES: EventFieldType[] = ['TEXT', 'TEXTAREA', 'EMAIL', 'PHONE', 'SELECT', 'MULTI_SELECT', 'RADIO', 'DATE', 'FILE']
// The first two fields (name, email) are the permanent baseline every
// registration form carries — protected by position, not by a fixed id,
// since real records use whatever ids they were created with (f1/f2, etc).
const BASELINE_COUNT = 2

// A glanceable icon per field type — this is what makes the builder read as
// a real form-builder tool rather than a bare list of rows. Same icon
// appears in the field-type <Select> items and as the leading badge on each
// row, so the row's icon updates the moment its type changes.
const FIELD_TYPE_ICONS: Record<EventFieldType, LucideIcon> = {
  TEXT: Type,
  TEXTAREA: AlignLeft,
  EMAIL: MailIcon,
  PHONE: Phone,
  SELECT: ChevronDownSquare,
  MULTI_SELECT: ListChecks,
  RADIO: CircleDot,
  DATE: Calendar,
  FILE: Paperclip,
}

function defaultBaselineFields(): EventFormField[] {
  return [
    { id: 'name', fieldType: 'TEXT', labelAr: 'الاسم الكامل', labelEn: 'Full name', isRequired: true, options: null, displayOrder: 0, helpTextAr: null, helpTextEn: null },
    { id: 'email', fieldType: 'EMAIL', labelAr: 'البريد الإلكتروني', labelEn: 'Email', isRequired: true, options: null, displayOrder: 1, helpTextAr: null, helpTextEn: null },
  ]
}

function initialFields(workshop: WorkshopEvent | undefined): EventFormField[] {
  const sorted = [...(workshop?.formFields ?? [])].sort((a, b) => a.displayOrder - b.displayOrder)
  return sorted.length >= BASELINE_COUNT ? sorted : [...defaultBaselineFields(), ...sorted]
}

export function WorkshopFormBuilderPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: workshop, isPending } = useStaffWorkshop(id ?? '')
  const [fields, setFields] = useState<EventFormField[]>(() => initialFields(workshop))
  const setFormFields = useSetWorkshopFormFields()

  // The workshop arrives asynchronously now, so the initial state above is a
  // placeholder until it lands. Keyed on id rather than the object, so a
  // background refetch can't wipe fields the user is mid-edit on.
  useEffect(() => {
    if (workshop) setFields(initialFields(workshop))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workshop?.id])

  if (isPending) {
    return (
      <div className="max-w-2xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-7 w-56" />
        </div>
        <FormSectionSkeleton fields={3} />
      </div>
    )
  }

  function addField() {
    setFields((prev) => [
      ...prev,
      {
        id: `field-${prev.length}-${Date.now()}`,
        fieldType: 'TEXT',
        labelAr: '',
        labelEn: '',
        isRequired: false,
        options: null,
        displayOrder: prev.length,
        helpTextAr: null,
        helpTextEn: null,
      },
    ])
  }

  function updateField(id: string, patch: Partial<EventFormField>) {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }

  function removeField(id: string) {
    setFields((prev) => prev.filter((f) => f.id !== id))
  }

  function moveField(index: number, direction: -1 | 1) {
    setFields((prev) => {
      const target = index + direction
      if (index < BASELINE_COUNT || target < BASELINE_COUNT || target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  /**
   * Saves the form definition.
   *
   * Uses the dedicated form-fields endpoint rather than a general workshop
   * update: the API refuses this change once anyone has registered, because
   * answers are keyed by field id and deleting a field would orphan the
   * responses already collected. That refusal surfaces here as an error rather
   * than a silent no-op.
   */
  async function handleSave() {
    if (!workshop) return
    const ordered = fields.map((f, i) => ({ ...f, displayOrder: i + 1 }))
    await setFormFields.mutateAsync({ id: workshop.id, fields: ordered })
    navigate('/dashboard/workshops')
  }

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader eyebrow={workshop ? (isAr ? workshop.titleAr : workshop.titleEn) : undefined} title={t('formBuilder.title')} description={t('formBuilder.description')} />
      <p className="text-sm text-muted-foreground">{t('formBuilder.baseline')}</p>

      <FormSection title={t('formBuilder.title')}>
        <div className="space-y-4">
          {fields.map((field, index) => {
            const isBaseline = index < BASELINE_COUNT
            const TypeIcon = FIELD_TYPE_ICONS[field.fieldType]
            return (
              <div key={field.id} className="flex items-start gap-2 rounded-md border border-border p-3">
                <div className="mt-2.5 flex shrink-0 flex-col">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('formBuilder.moveUp')}
                    disabled={isBaseline || index <= BASELINE_COUNT}
                    onClick={() => moveField(index, -1)}
                  >
                    <ChevronUp aria-hidden className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('formBuilder.moveDown')}
                    disabled={isBaseline || index >= fields.length - 1}
                    onClick={() => moveField(index, 1)}
                  >
                    <ChevronDown aria-hidden className="size-3.5" />
                  </Button>
                </div>
                <div
                  aria-hidden
                  className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
                >
                  <TypeIcon className="size-4" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t('formBuilder.fieldNumber', { number: index + 1 })}
                    </p>
                    {isBaseline && <Badge variant="outline">{t('formBuilder.baselineBadge')}</Badge>}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      placeholder={t('formBuilder.fieldLabel')}
                      aria-label={t('formBuilder.fieldLabel')}
                      value={field.labelAr}
                      disabled={isBaseline}
                      onChange={(e) => updateField(field.id, { labelAr: e.target.value })}
                    />
                    <Select
                      value={field.fieldType}
                      disabled={isBaseline}
                      onValueChange={(v) => updateField(field.id, { fieldType: v as EventFieldType })}
                    >
                      <SelectTrigger aria-label={t('formBuilder.fieldType')}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FIELD_TYPES.map((ft) => {
                          const ItemIcon = FIELD_TYPE_ICONS[ft]
                          return (
                            <SelectItem key={ft} value={ft}>
                              <span className="flex items-center gap-2">
                                <ItemIcon aria-hidden className="size-3.5 text-muted-foreground" />
                                {t(`formBuilder.fieldTypes.${ft}`)}
                              </span>
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  {(field.fieldType === 'SELECT' || field.fieldType === 'RADIO' || field.fieldType === 'MULTI_SELECT') && (
                    <Input
                      placeholder={t('formBuilder.options')}
                      aria-label={t('formBuilder.options')}
                      value={field.options?.join(', ') ?? ''}
                      onChange={(e) => updateField(field.id, { options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                    />
                  )}
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`req-${field.id}`}
                      checked={field.isRequired}
                      disabled={isBaseline}
                      onCheckedChange={(checked) => updateField(field.id, { isRequired: !!checked })}
                    />
                    <Label htmlFor={`req-${field.id}`} className="font-normal">
                      {t('formBuilder.required')}
                    </Label>
                  </div>
                </div>
                {!isBaseline && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t('common.delete')}
                    onClick={() => removeField(field.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            )
          })}
          <Button type="button" variant="outline" size="sm" onClick={addField}>
            <Plus className="me-2 size-4" />
            {t('formBuilder.addField')}
          </Button>
        </div>
      </FormSection>

      <Button onClick={handleSave} disabled={setFormFields.isPending}>
        {t('common.save')}
      </Button>
    </div>
  )
}
