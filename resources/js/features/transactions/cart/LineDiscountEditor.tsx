import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/format'
import { MobileNumberInput } from '@/features/mobile'
import { ResponsiveFormSurface } from '@/features/mobile/ResponsiveFormSurface'
import {
  computeLineDiscountAmount,
  type LineDiscount,
  type LineDiscountMode,
} from '@/domain/transactions/line-discount'

interface LineDiscountEditorProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The line the discount applies to. */
  productName: string
  /** The line total before the discount. */
  lineTotal: number
  /** The discount currently on the line. */
  discount: LineDiscount
  onApply: (discount: LineDiscount) => void
}

/**
 * Set the discount on a single line.
 *
 * A line can be discounted by a percentage or by a flat rupee amount, and the
 * cashier chooses which — the same choice the whole-bill discount offers. The
 * rupee effect of either is shown before it is applied, and the server
 * recomputes both, so this is a request rather than the authority.
 */
export function LineDiscountEditor({
  open,
  onOpenChange,
  productName,
  lineTotal,
  discount,
  onApply,
}: LineDiscountEditorProps) {
  const [mode, setMode] = useState<LineDiscountMode>(discount.mode)
  const [value, setValue] = useState(discount.value ? String(discount.value) : '')

  useEffect(() => {
    if (open) {
      setMode(discount.mode)
      setValue(discount.value ? String(discount.value) : '')
    }
  }, [open, discount.mode, discount.value])

  const parsed = parseFloat(value)
  const amount = computeLineDiscountAmount(lineTotal, { mode, value: Number.isFinite(parsed) ? parsed : 0 })

  return (
    <ResponsiveFormSurface
      open={open}
      onOpenChange={onOpenChange}
      title="Line discount"
      description={productName}
      footer={
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => { onApply({ mode, value: 0 }); onOpenChange(false) }}
            className="h-11 flex-1 rounded-lg border border-border text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => { onApply({ mode, value: Number.isFinite(parsed) ? Math.max(0, parsed) : 0 }); onOpenChange(false) }}
            className="h-11 flex-1 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          >
            Apply
          </button>
        </div>
      }
    >
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {/* Same toggle the bill discount uses, so the two controls read alike. */}
          <div
            role="radiogroup"
            aria-label="Discount type"
            className="inline-flex items-center rounded-lg border border-input bg-muted/30 p-0.5"
          >
            {(['flat', 'pct'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                  mode === m
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {m === 'flat' ? 'Rs.' : '%'}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            {mode === 'flat' ? 'Amount off this line' : 'Percentage off this line'}
          </span>
        </div>

        {mode === 'flat' ? (
          <MobileNumberInput
            id="line-discount-amount"
            value={value}
            onChange={setValue}
            prefix="Rs."
            inputMode="decimal"
            placeholder="0"
          />
        ) : (
          <MobileNumberInput
            id="line-discount-percent"
            value={value}
            onChange={setValue}
            suffix="%"
            inputMode="decimal"
            placeholder="0"
          />
        )}
      </div>

      <div className="space-y-1.5 rounded-lg bg-muted/40 p-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Line total</span>
          <span className="font-semibold tabular-nums">{formatCurrency(lineTotal)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Discount</span>
          <span className={cn('font-semibold tabular-nums', amount > 0 && 'text-amber-600')}>
            -{formatCurrency(amount)}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-border pt-1.5">
          <span className="font-medium">After discount</span>
          <span className="font-bold tabular-nums">{formatCurrency(lineTotal - amount)}</span>
        </div>
      </div>
    </ResponsiveFormSurface>
  )
}
