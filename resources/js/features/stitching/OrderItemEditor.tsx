import { Link2, Scissors, Trash2, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/format'
import { MeasurementInputs } from './MeasurementInputs'
import { garmentTypeFor, lineTotalPreview } from './measurements'
import type { GarmentType, OrderItemState, ProfileOption } from './types'

interface OrderItemEditorProps {
  index: number
  item: OrderItemState
  garmentTypes: GarmentType[]
  profiles: ProfileOption[]
  customerSelected: boolean
  mode: 'create' | 'edit'
  errors: Record<string, string>
  onChange: (patch: Partial<OrderItemState>) => void
  onRemove: () => void
  canRemove: boolean
}

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring disabled:cursor-not-allowed disabled:opacity-60'

export function OrderItemEditor({
  index,
  item,
  garmentTypes,
  profiles,
  customerSelected,
  mode,
  errors,
  onChange,
  onRemove,
  canRemove,
}: OrderItemEditorProps) {
  const type = garmentTypeFor(garmentTypes, item.garment_type_id)
  const fields = type?.fields ?? []
  const profilesForType = profiles.filter((profile) => profile.garment_type_id === item.garment_type_id)
  const lineTotal = lineTotalPreview(item.quantity, item.unit_price, item.additional_charges, item.discount_amount)
  const error = (key: string) => errors[`items.${index}.${key}`]
  const unit = fields[0]?.unit ?? ''

  const selectGarment = (value: string) => {
    const garmentTypeId = value === '' ? '' : Number(value)
    const nextType = garmentTypeFor(garmentTypes, garmentTypeId)
    const measurements: Record<number, string> = {}

    for (const field of nextType?.fields ?? []) {
      measurements[field.id] = ''
    }

    onChange({ garment_type_id: garmentTypeId, measurements, measurement_profile_id: null })
  }

  const selectProfile = (value: string) => {
    if (value === '') {
      onChange({ measurement_profile_id: null })
      return
    }

    const profile = profilesForType.find((candidate) => candidate.id === Number(value))

    if (!profile) return

    const measurements: Record<number, string> = {}

    for (const field of fields) {
      const saved = profile.measurements[field.code]
      measurements[field.id] = saved === undefined || saved === null ? '' : String(saved)
    }

    onChange({ measurement_profile_id: profile.id, measurements })
  }

  if (!type && item.garment_type_id !== '') {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
        <div className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <div className="flex-1">
            <p className="font-medium">{item.garment_name ?? 'Garment'} is no longer an active garment type.</p>
            <p className="mt-1 text-xs">
              Its measurements are kept exactly as recorded. Leave it to preserve the history, or remove it explicitly.
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
              {(item.snapshot ?? []).map((row) => (
                <div key={`${row.code}-${row.field_id}`} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="font-medium">
                    {row.value} {row.unit}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          {canRemove && (
            <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label="Remove garment">
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-background">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
            {index + 1}
          </span>
          <Scissors className="size-4 text-muted-foreground" />
          Garment {index + 1}
        </div>
        {canRemove && (
          <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label="Remove garment">
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>

      <div className="space-y-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">Garment type *</span>
            <select
              value={item.garment_type_id}
              onChange={(event) => selectGarment(event.target.value)}
              className={selectClass}
              aria-invalid={Boolean(error('garment_type_id'))}
            >
              <option value="">Select a garment…</option>
              {garmentTypes.map((garment) => (
                <option key={garment.id} value={garment.id}>
                  {garment.name}
                </option>
              ))}
            </select>
            {error('garment_type_id') && <p className="text-xs text-destructive">{error('garment_type_id')}</p>}
          </label>

          <label className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Link2 className="size-3" />
              Saved measurement profile
            </span>
            <select
              value={item.measurement_profile_id ?? ''}
              onChange={(event) => selectProfile(event.target.value)}
              className={selectClass}
              disabled={!customerSelected || profilesForType.length === 0}
            >
              <option value="">
                {!customerSelected
                  ? 'Select a customer first'
                  : profilesForType.length === 0
                    ? 'No saved profiles for this garment'
                    : 'Manual measurements'}
              </option>
              {profilesForType.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}
                </option>
              ))}
            </select>
            {error('measurement_profile_id') && (
              <p className="text-xs text-destructive">{error('measurement_profile_id')}</p>
            )}
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">Quantity *</span>
            <Input
              type="number"
              min={1}
              value={item.quantity}
              onChange={(event) => onChange({ quantity: Math.max(1, Number(event.target.value) || 1) })}
              aria-invalid={Boolean(error('quantity'))}
            />
            {error('quantity') && <p className="text-xs text-destructive">{error('quantity')}</p>}
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">Unit price *</span>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={item.unit_price}
              onChange={(event) => onChange({ unit_price: event.target.value })}
              aria-invalid={Boolean(error('unit_price'))}
            />
            {error('unit_price') && <p className="text-xs text-destructive">{error('unit_price')}</p>}
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">Extra charges</span>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={item.additional_charges}
              onChange={(event) => onChange({ additional_charges: event.target.value })}
            />
            {error('additional_charges') && <p className="text-xs text-destructive">{error('additional_charges')}</p>}
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">Line discount</span>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={item.discount_amount}
              onChange={(event) => onChange({ discount_amount: event.target.value })}
            />
            {error('discount_amount') && <p className="text-xs text-destructive">{error('discount_amount')}</p>}
          </label>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm">
          <span className="text-muted-foreground">Line total (preview)</span>
          <span className="font-semibold text-foreground">{formatCurrency(lineTotal)}</span>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Measurements {unit ? `(${unit})` : ''}
            </span>
            <span className="text-[11px] text-muted-foreground">Order only – the saved profile is not changed</span>
          </div>
          <MeasurementInputs
            fields={fields}
            values={item.measurements}
            onChange={(fieldId, value) =>
              onChange({ measurements: { ...item.measurements, [fieldId]: value } })
            }
          />
          {error('measurements') && <p className="text-xs text-destructive">{error('measurements')}</p>}
        </div>

        {mode === 'create' && (
          <div className="rounded-lg border border-dashed border-border p-3">
            <label className="flex items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                className="size-3.5 accent-primary"
                checked={item.save_profile_name !== ''}
                onChange={(event) =>
                  onChange({
                    save_profile_name: event.target.checked ? `${type?.name ?? 'Garment'} profile` : '',
                  })
                }
              />
              Also save these measurements as a new customer profile
            </label>
            {item.save_profile_name !== '' && (
              <Input
                className="mt-2"
                value={item.save_profile_name}
                onChange={(event) => onChange({ save_profile_name: event.target.value })}
                placeholder="Profile name"
              />
            )}
            {error('save_profile_name') && <p className="mt-1 text-xs text-destructive">{error('save_profile_name')}</p>}
          </div>
        )}

        <details className="group">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">
            Fabric, design and notes
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Fabric / material</span>
              <textarea
                value={item.fabric_description}
                onChange={(event) => onChange({ fabric_description: event.target.value })}
                rows={2}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Design / style</span>
              <textarea
                value={item.design_notes}
                onChange={(event) => onChange({ design_notes: event.target.value })}
                rows={2}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Item notes</span>
              <textarea
                value={item.item_notes}
                onChange={(event) => onChange({ item_notes: event.target.value })}
                rows={2}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
              />
            </label>
          </div>
        </details>
      </div>
    </div>
  )
}
