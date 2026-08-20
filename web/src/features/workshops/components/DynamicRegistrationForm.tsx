import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { EventFormField } from '@/types'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'

// Builds the Zod schema and renders inputs from the workshop's own field
// definitions at render time — this is the piece that makes "different
// workshops can ask different questions" real (see docs/phases/phase-6-workshops.md).
// The real per-workshop form builder (dashboard side) is still Phase 6 — this
// mock version renders a fixed field set per workshop from web/src/mocks/workshops.ts.
function buildSchema(fields: EventFormField[]) {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const field of fields) {
    let base: z.ZodTypeAny
    switch (field.fieldType) {
      case 'EMAIL':
        base = z.string().email()
        break
      case 'MULTI_SELECT':
        base = z.array(z.string())
        break
      case 'DATE':
        base = z.string()
        break
      default:
        base = z.string()
    }
    shape[field.id] = field.isRequired
      ? field.fieldType === 'MULTI_SELECT'
        ? (base as z.ZodArray<z.ZodString>).min(1)
        : (base as z.ZodString).min(1)
      : base.optional()
  }
  return z.object(shape)
}

interface Props {
  fields: EventFormField[]
  onSubmit: (values: Record<string, unknown>) => void
  submitLabel: string
}

export function DynamicRegistrationForm({ fields, onSubmit, submitLabel }: Props) {
  const { i18n } = useTranslation()
  const isAr = i18n.language === 'ar'
  const schema = buildSchema(fields)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {fields
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((field) => {
          const label = isAr ? field.labelAr : field.labelEn
          const help = isAr ? field.helpTextAr : field.helpTextEn
          const error = errors[field.id]

          return (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={field.id}>
                {label}
                {field.isRequired && <span className="text-destructive"> *</span>}
              </Label>

              {(field.fieldType === 'TEXT' || field.fieldType === 'EMAIL' || field.fieldType === 'PHONE' || field.fieldType === 'DATE') && (
                <Input
                  id={field.id}
                  type={field.fieldType === 'EMAIL' ? 'email' : field.fieldType === 'DATE' ? 'date' : 'text'}
                  {...register(field.id)}
                />
              )}

              {field.fieldType === 'TEXTAREA' && <Textarea id={field.id} rows={3} {...register(field.id)} />}

              {field.fieldType === 'SELECT' && field.options && (
                <Controller
                  control={control}
                  name={field.id}
                  render={({ field: controllerField }) => (
                    <Select onValueChange={controllerField.onChange} value={controllerField.value as string | undefined}>
                      <SelectTrigger id={field.id}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {field.options!.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}

              {field.fieldType === 'RADIO' && field.options && (
                <Controller
                  control={control}
                  name={field.id}
                  render={({ field: controllerField }) => (
                    <RadioGroup onValueChange={controllerField.onChange} value={controllerField.value as string | undefined}>
                      {field.options!.map((opt) => (
                        <div key={opt} className="flex items-center gap-2">
                          <RadioGroupItem value={opt} id={`${field.id}-${opt}`} />
                          <Label htmlFor={`${field.id}-${opt}`} className="font-normal">
                            {opt}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}
                />
              )}

              {field.fieldType === 'MULTI_SELECT' && field.options && (
                <div className="space-y-2">
                  {field.options.map((opt) => (
                    <div key={opt} className="flex items-center gap-2">
                      <Checkbox id={`${field.id}-${opt}`} />
                      <Label htmlFor={`${field.id}-${opt}`} className="font-normal">
                        {opt}
                      </Label>
                    </div>
                  ))}
                </div>
              )}

              {field.fieldType === 'FILE' && <Input id={field.id} type="file" {...register(field.id)} />}

              {help && <p className="text-xs text-muted-foreground">{help}</p>}
              {error && <p className="text-sm text-destructive">{String(error.message)}</p>}
            </div>
          )
        })}

      <Button type="submit" disabled={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
