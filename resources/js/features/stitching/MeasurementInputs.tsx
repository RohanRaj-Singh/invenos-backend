import { Input } from '@/components/ui/input'
import type { MeasurementField } from './types'

interface MeasurementInputsProps {
  fields: MeasurementField[]
  values: Record<number, string>
  onChange: (fieldId: number, value: string) => void
  disabled?: boolean
}

export function MeasurementInputs({ fields, values, onChange, disabled = false }: MeasurementInputsProps) {
  if (fields.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        This garment type has no active measurement fields.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {fields.map((field) => (
        <label key={field.id} className="space-y-1">
          <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <span className="truncate">{field.label}</span>
            {field.is_required && <span className="text-destructive">*</span>}
            <span className="uppercase opacity-70">({field.unit})</span>
          </span>
          <Input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={values[field.id] ?? ''}
            onChange={(event) => onChange(field.id, event.target.value)}
            placeholder="0"
            disabled={disabled}
          />
          {field.help_text && (
            <span className="block text-[10px] leading-snug text-muted-foreground/80">{field.help_text}</span>
          )}
        </label>
      ))}
    </div>
  )
}
