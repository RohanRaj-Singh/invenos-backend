import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface PaymentSummaryProps {
  grandTotal: number
  received: number
  applied: number
  change: number
  outstanding: number
  /** Money held on the customer's account instead of being handed back. */
  advance?: number
  /** Noun for the first row, e.g. "Sale" or "Purchase". */
  documentLabel: string
  /** Hide the total row when the caller already shows it as a hero figure. */
  hideTotal?: boolean
  /** Horizontal layout for the desktop bar, which is one row tall. */
  variant?: 'block' | 'inline'
  className?: string
}

/**
 * The numbers a cashier has to reconcile before confirming.
 *
 * One component for every payment surface, so the desktop bar, the mobile
 * drawer and the confirm dialog cannot present the same financial state
 * differently. It never calculates: `applied`, `change`, `advance` and
 * `outstanding` are computed once in domain/transactions/payment-domain.ts and
 * passed in.
 *
 * The inline variant stacks the label above the value. Laid out as
 * label-then-value pairs on one line the figures ran together into a
 * sentence, and the cashier had to read it word by word to tell the change
 * from the applied amount.
 */
export default function PaymentSummary({
  grandTotal,
  received,
  applied,
  change,
  outstanding,
  advance = 0,
  documentLabel,
  hideTotal = false,
  variant = 'block',
  className,
}: PaymentSummaryProps) {
  const rows: { label: string; value: number; tone?: string }[] = []

  if (!hideTotal) {
    rows.push({ label: `${documentLabel} Total`, value: grandTotal })
  }
  rows.push({ label: 'Received', value: received })
  rows.push({ label: 'Applied', value: applied })

  // Change and advance are alternatives, never both. Showing both rows when
  // only one applies would imply the cashier is doing both.
  if (advance > 0) {
    rows.push({ label: 'Advance', value: advance, tone: 'text-blue-600' })
  } else {
    rows.push({ label: 'Change', value: change, tone: change > 0 ? 'text-emerald-600' : undefined })
  }

  rows.push({ label: 'Remaining', value: outstanding, tone: outstanding > 0 ? 'text-amber-600' : undefined })

  if (variant === 'inline') {
    return (
      <div className={cn('flex flex-wrap items-stretch gap-x-4 gap-y-2', className)}>
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {row.label}
            </div>
            <div className={cn('text-sm font-semibold tabular-nums leading-tight', row.tone)}>
              {formatCurrency(row.value)}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className={cn('rounded-xl border border-border divide-y divide-border text-sm', className)}>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between px-4 py-2">
          <span className="text-muted-foreground">{row.label}</span>
          <span className={cn('font-semibold tabular-nums', row.tone)}>
            {formatCurrency(row.value)}
          </span>
        </div>
      ))}
    </div>
  )
}
