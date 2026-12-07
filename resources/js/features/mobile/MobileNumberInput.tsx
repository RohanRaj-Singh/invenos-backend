import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MobileNumberInputProps {
  id?: string
  value: string | number
  onChange: (value: string) => void
  inputMode?: 'numeric' | 'decimal' | 'tel'
  prefix?: string
  suffix?: string
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  className?: string
  'aria-invalid'?: boolean
}

/**
 * Number input tuned for mobile keyboards.
 *
 * Deliberately has no stepper: quantity increments are unit-dependent
 * (`domain/products/unit-stepping.ts`) and belong to the caller, not to a
 * generic presentation component. `inputMode` gives the right keypad without the
 * `type="number"` spinner or iOS zoom-on-focus.
 */
export function MobileNumberInput({
  id,
  value,
  onChange,
  inputMode = 'decimal',
  prefix,
  suffix,
  disabled,
  readOnly,
  placeholder,
  className,
  'aria-invalid': ariaInvalid,
}: MobileNumberInputProps) {
  return (
    <div
      className={cn(
        // 44px tall so it is comfortably tappable.
        'flex h-11 items-center gap-1.5 rounded-lg border border-input bg-transparent px-3',
        'focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30',
        'aria-[invalid=true]:border-destructive',
        disabled && 'cursor-not-allowed bg-input/50 opacity-60',
        className
      )}
      aria-invalid={ariaInvalid}
    >
      {prefix && <span className="shrink-0 text-sm text-muted-foreground">{prefix}</span>}

      <input
        id={id}
        // text + inputMode avoids the number spinner and mobile zoom, while still
        // opening a numeric keypad.
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        enterKeyHint="done"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        aria-invalid={ariaInvalid}
        className="h-full w-full min-w-0 bg-transparent text-base tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm"
      />

      {suffix && <span className="shrink-0 text-sm text-muted-foreground">{suffix}</span>}
    </div>
  )
}

interface MobileStepperProps {
  value: number
  onStep: (direction: 1 | -1) => void
  /** Caller-provided increment. Never assume 1 — units differ. */
  step: number
  min?: number
  max?: number
  disabled?: boolean
  formatValue?: (value: number) => string
}

/**
 * Optional +/- control for quantities. `step` is required so a caller cannot
 * accidentally fall back to a wrong increment for pack or gram units.
 */
export function MobileNumberStepper({
  value,
  onStep,
  step,
  min,
  max,
  disabled,
  formatValue,
}: MobileStepperProps) {
  const atMin = min !== undefined && value - step < min
  const atMax = max !== undefined && value + step > max

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onStep(-1)}
        disabled={disabled || atMin}
        aria-label={`Decrease by ${step}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
      >
        <Minus className="size-4" />
      </button>

      <span className="min-w-12 text-center text-sm font-medium tabular-nums">
        {formatValue ? formatValue(value) : value}
      </span>

      <button
        type="button"
        onClick={() => onStep(1)}
        disabled={disabled || atMax}
        aria-label={`Increase by ${step}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
      >
        <Plus className="size-4" />
      </button>
    </div>
  )
}
