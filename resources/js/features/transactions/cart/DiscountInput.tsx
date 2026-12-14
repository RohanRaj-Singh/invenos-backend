import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { computeCartDiscount } from '@/domain/transactions/cart-domain'
import { MobileNumberInput } from '@/features/mobile'

export type DiscountMode = 'flat' | 'pct'

interface DiscountInputProps {
  subtotal: number
  /** Discount amount in rupees. */
  discount: number
  /** Percentage as typed, as a string. Empty string means "not a percentage". */
  discountPercent: string
  mode: DiscountMode
  onModeChange: (mode: DiscountMode) => void
  onDiscountChange: (amount: number) => void
  onPercentChange: (percent: string) => void
  /** Rendered inside a mobile sheet rather than a table cell. */
  variant?: 'inline' | 'sheet'
  className?: string
}

/**
 * One discount control, used by both transaction screens and both layouts.
 *
 * The discount used to be expressed with one state variable that meant
 * "percent" on desktop and "rupees" on mobile, so a 10% discount rendered as
 * "Rs. 10" under a rupee prefix after a layout switch — and was persisted that
 * way. Here the amount and the percentage are separate values with one
 * meaning each, and this component is the only place they are related.
 */
export function DiscountInput({
  subtotal,
  discount,
  discountPercent,
  mode,
  onModeChange,
  onDiscountChange,
  onPercentChange,
  variant = 'inline',
  className,
}: DiscountInputProps) {
  const [localPercent, setLocalPercent] = useState(discountPercent)

  // Keep the local percent in step with an external change (a preset button,
  // or a restored cart) without letting the two drift apart.
  useEffect(() => {
    setLocalPercent(discountPercent)
  }, [discountPercent])

  const applyPercent = (raw: string) => {
    setLocalPercent(raw)
    onPercentChange(raw)
    const pct = parseFloat(raw) || 0
    onDiscountChange(computeCartDiscount(subtotal, pct))
  }

  const applyFlat = (raw: string) => {
    const value = parseFloat(raw) || 0
    onDiscountChange(Math.max(0, value))
  }

  const modeToggle = (
    <div className="flex items-center rounded-lg border border-input bg-muted/30 p-0.5">
      {(['flat', 'pct'] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onModeChange(m)}
          className={cn(
            'px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors',
            mode === m
              ? 'bg-background shadow-sm text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {m === 'flat' ? 'Rs.' : '%'}
        </button>
      ))}
    </div>
  )

  if (variant === 'sheet') {
    return (
      <div className={cn('space-y-3', className)}>
        <div className="flex items-center gap-2">
          {modeToggle}
          <span className="text-xs text-muted-foreground">
            {mode === 'flat' ? 'Amount off' : 'Percentage off'}
          </span>
        </div>

        {mode === 'flat' ? (
          <MobileNumberInput
            id="discount-amount"
            value={discount > 0 ? String(discount) : ''}
            onChange={applyFlat}
            prefix="Rs."
            inputMode="decimal"
          />
        ) : (
          <MobileNumberInput
            id="discount-percent"
            value={localPercent}
            onChange={applyPercent}
            suffix="%"
            inputMode="decimal"
          />
        )}

        {/* Presets stay because they are faster than typing on a phone. */}
        <div className="grid grid-cols-4 gap-1.5">
          {[0, 5, 10, 20].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => {
                const value = Math.round(subtotal * (pct / 100) * 100) / 100
                onDiscountChange(value)
                onPercentChange(pct === 0 ? '' : String(pct))
                setLocalPercent(pct === 0 ? '' : String(pct))
              }}
              className={cn(
                'h-10 rounded-lg border border-border text-xs font-medium transition-colors hover:bg-muted',
                mode === 'pct' && localPercent === String(pct) && 'border-primary bg-primary/5 text-primary',
              )}
            >
              {pct === 0 ? 'None' : `${pct}%`}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {modeToggle}
      {mode === 'flat' ? (
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground">Rs.</span>
          <input
            type="number"
            value={discount > 0 ? String(discount) : ''}
            onChange={(e) => applyFlat(e.target.value)}
            placeholder="0"
            className="w-20 h-9 px-2 rounded-md border border-input bg-background text-sm text-right outline-none focus:border-ring tabular-nums coarse:h-11"
            min="0"
          />
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <input
            type="number"
            value={localPercent}
            onChange={(e) => applyPercent(e.target.value)}
            placeholder="0"
            className="w-16 h-9 px-2 rounded-md border border-input bg-background text-sm text-right outline-none focus:border-ring tabular-nums coarse:h-11"
            min="0"
            max="100"
          />
          <span className="text-[10px] text-muted-foreground">%</span>
        </div>
      )}
    </div>
  )
}
