import { useState } from 'react'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/format'
import { computeTenderSummary, resolveTendered, type TenderOutcome } from '@/domain/transactions/payment-domain'

export interface PaymentOutcomeSelectorProps {
  /** The total of the bill. */
  grandTotal: number
  /** The amount the operator typed, as a raw string. */
  amountPaid: string
  /** The chosen outcome for money received beyond the bill. */
  outcome: TenderOutcome
  onOutcomeChange: (outcome: TenderOutcome) => void
  /** Whether an advance may be held: it needs a customer to hold it against. */
  canHoldAdvance: boolean
  className?: string
}

/**
 * What to do with money received beyond the bill.
 *
 * Two outcomes are possible and the operator has to be told which will
 * happen before they confirm:
 *
 * - Return change: the excess is handed back.
 * - Keep as advance: the excess is held on the customer's account against a
 *   future bill.
 *
 * This is a two-way choice, so it is a segmented toggle rather than a pair of
 * cards: the amount and the choice sit on one line, and the payment summary
 * already shows what the selected outcome does with the money. A big button
 * pair pushed the summary out of view and gave the choice more weight than the
 * decision deserves.
 *
 * The control only appears when there is an excess to decide about, so the
 * common case is not cluttered by a control that does nothing.
 */
export function PaymentOutcomeSelector({
  grandTotal,
  amountPaid,
  outcome,
  onOutcomeChange,
  canHoldAdvance,
  className,
}: PaymentOutcomeSelectorProps) {
  const tender = computeTenderSummary(
    resolveTendered(amountPaid, grandTotal),
    grandTotal,
    outcome,
  )

  // Nothing to decide about: the bill is settled exactly.
  if (tender.received <= tender.applied) return null

  const excess = tender.received - tender.applied

  const options: { id: TenderOutcome; label: string; title: string }[] = [
    {
      id: 'change',
      label: 'Change',
      title: `Hand ${formatCurrency(excess)} back to the customer`,
    },
  ]

  if (canHoldAdvance) {
    options.push({
      id: 'advance',
      label: 'Advance',
      title: `Hold ${formatCurrency(excess)} on the customer's account`,
    })
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-x-2.5 gap-y-1.5', className)}>
      <span className="text-xs text-muted-foreground">
        Excess{' '}
        <span className="font-semibold text-foreground tabular-nums">{formatCurrency(excess)}</span>
      </span>

      <div
        role="radiogroup"
        aria-label="Excess cash outcome"
        className="inline-flex items-center rounded-lg border border-input bg-muted/30 p-0.5"
      >
        {options.map((option) => {
          const selected = outcome === option.id
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              title={option.title}
              onClick={() => onOutcomeChange(option.id)}
              className={cn(
                // Larger on touch, tighter on the desktop bar.
                'rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:px-2 sm:py-0.5',
                selected
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {!canHoldAdvance && (
        <span className="text-[11px] text-muted-foreground">
          An advance needs a customer to hold it against
        </span>
      )}
    </div>
  )
}

/**
 * A hook that owns the tender outcome, so every payment surface agrees on it.
 */
export function useTenderOutcome(initial: TenderOutcome = 'change') {
  const [outcome, setOutcome] = useState<TenderOutcome>(initial)
  return { outcome, setOutcome }
}
