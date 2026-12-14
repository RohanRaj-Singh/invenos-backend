import { cn } from '@/lib/utils'

export interface UnitOption {
  id: string
  label: string
}

interface UnitSelectorProps {
  /** Every selectable unit, in display order. Includes measurement options. */
  options: UnitOption[]
  value: string
  onChange: (unitId: string) => void
  /** Shown instead of any control when there is one or no unit. */
  unitLabel?: string
  disabled?: boolean
  className?: string
}

/**
 * Adaptive unit control.
 *
 * - no units, or one unit: plain text, because a dropdown with a single option
 *   is a control that can only be got wrong
 * - two units: two pills, one tap, no popup
 * - three or more: a compact select, which is the only shape that scales
 *
 * Measurement options (__custom_gram etc.) count towards the threshold: a
 * weight product usually has a selling pack plus two custom units.
 */
export default function UnitSelector({
  options,
  value,
  onChange,
  unitLabel,
  disabled = false,
  className,
}: UnitSelectorProps) {
  if (options.length === 0) {
    return unitLabel ? (
      <span className={cn('text-xs text-muted-foreground', className)}>{unitLabel}</span>
    ) : null
  }

  if (options.length === 1) {
    // One unit is not a choice. Showing it as a static label keeps the row
    // width stable and removes a control that cannot change anything.
    return (
      <span className={cn('text-xs font-medium text-foreground', className)}>
        {options[0].label}
      </span>
    )
  }

  if (options.length === 2) {
    return (
      <div
        role="radiogroup"
        aria-label="Unit"
        className={cn('inline-flex rounded-lg border border-input bg-background p-0.5', className)}
      >
        {options.map((option) => {
          const selected = option.id === value
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => { if (!selected) onChange(option.id) }}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 coarse:min-h-11',
                selected
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      aria-label="Unit"
      className={cn(
        'h-8 w-full rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-50 coarse:h-11',
        className,
      )}
    >
      {options.map((option) => (
        <option key={option.id} value={option.id}>{option.label}</option>
      ))}
    </select>
  )
}
