import { Button } from '@/components/ui/button'
import { CheckCircle2, History, Pause, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { computeTenderSummary, resolveTendered, type TenderOutcome } from '@/domain/transactions/payment-domain'
import PaymentSummary from '@/features/transactions/payment/PaymentSummary'
import { PaymentOutcomeSelector } from '@/features/transactions/payment/PaymentOutcomeSelector'
import { ShortcutHint } from '@/features/transactions/keyboard/ShortcutHint'
import type { PaymentMethod } from '@/types'

interface PaymentMethodOption {
  id: PaymentMethod
  label: string
  color: string
}

const DEFAULT_METHODS: PaymentMethodOption[] = [
  { id: 'cash', label: 'Cash', color: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' },
  { id: 'card', label: 'Card', color: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20' },
  { id: 'transfer', label: 'Transfer', color: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20' },
  { id: 'easypaisa', label: 'Easypaisa', color: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' },
  { id: 'jazzcash', label: 'JazzCash', color: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' },
]

interface PaymentPanelProps {
  paymentMethod: PaymentMethod
  onMethodChange: (m: PaymentMethod) => void
  amountPaid: string
  onAmountChange: (v: string) => void
  grandTotal: number
  methods?: PaymentMethodOption[]
  cartEmpty: boolean
  onHold?: () => void
  /** Omit to hide the held-sales list. */
  onHeld?: () => void
  heldCount?: number
  onClear: () => void
  onRecord: () => void
  holdLabel?: string
  recordLabel?: string
  showHold?: boolean
  onQuickPay?: (type: 'full' | 'half' | 'none') => void
  processing?: boolean
  /** Recording nothing at all needs the same permission the server enforces. */
  canCredit?: boolean
  /** Noun used in the summary rows, e.g. "Sale" or "Purchase". */
  documentLabel?: string
  /** What to do with cash received beyond the bill. */
  tenderOutcome?: TenderOutcome
  onTenderOutcomeChange?: (outcome: TenderOutcome) => void
  /** Whether an advance may be held: it needs a customer to hold it against. */
  canHoldAdvance?: boolean
}

export function PaymentPanel({
  paymentMethod,
  onMethodChange,
  amountPaid,
  onAmountChange,
  grandTotal,
  methods = DEFAULT_METHODS,
  cartEmpty,
  onHold,
  onHeld,
  heldCount = 0,
  onClear,
  onRecord,
  holdLabel = 'Hold',
  recordLabel = 'Record Sale',
  showHold = true,
  onQuickPay,
  processing = false,
  canCredit = true,
  documentLabel = 'Sale',
  tenderOutcome = 'change',
  onTenderOutcomeChange,
  canHoldAdvance = false,
}: PaymentPanelProps) {
  // One calculation, one presentation: the same numbers the mobile drawer and
  // the confirm dialog show.
  const tender = computeTenderSummary(
    resolveTendered(amountPaid, grandTotal),
    grandTotal,
    tenderOutcome,
  )

  return (
    <div className="border-t border-border bg-card px-5 py-3 shrink-0">
      <div className="flex flex-col gap-3">
        {/* ── Row 1: what is being paid, how, and the actions ── */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5">
            {methods.map((m) => (
              <button
                key={m.id}
                onClick={() => onMethodChange(m.id)}
                aria-pressed={paymentMethod === m.id}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all capitalize',
                  paymentMethod === m.id
                    ? `${m.color} shadow-sm`
                    : 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground whitespace-nowrap">Received</span>
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">Rs.</span>
              <input
                type="number"
                data-testid="pos-payment-amount"
                value={amountPaid}
                onChange={(e) => onAmountChange(e.target.value)}
                placeholder={String(grandTotal)}
                aria-label="Amount received"
                className="w-24 h-9 px-2 rounded-md border border-input bg-background text-sm font-semibold text-right outline-none focus:border-ring tabular-nums"
                min="0"
              />
            </div>
          </div>

          {onQuickPay && (
            <div className="flex items-center gap-1">
              <button onClick={() => onQuickPay('full')} className={cn('px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors border', amountPaid === String(grandTotal) ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : 'text-muted-foreground hover:text-foreground hover:bg-muted border-transparent')}>Full</button>
              <button onClick={() => onQuickPay('half')} className={cn('px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors border', amountPaid === String(Math.ceil(grandTotal / 2)) ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'text-muted-foreground hover:text-foreground hover:bg-muted border-transparent')}>Half</button>
              <button onClick={() => onQuickPay('none')} disabled={!canCredit} className={cn('px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors border disabled:pointer-events-none disabled:opacity-40', amountPaid === '0' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : 'text-muted-foreground hover:text-foreground hover:bg-muted border-transparent')}>None</button>
            </div>
          )}

          <div className="flex items-center gap-2 sm:ml-auto">
            {showHold && (
              <Button variant="outline" size="sm" className="gap-1.5 h-9" disabled={cartEmpty} onClick={onHold}>
                <Pause className="size-3.5" /> {holdLabel}
              </Button>
            )}
            {onHeld && heldCount > 0 && (
              <Button variant="outline" size="sm" className="gap-1.5 h-9" onClick={onHeld}>
                <History className="size-3.5" /> Held ({heldCount})
              </Button>
            )}
            <Button variant="outline" size="sm" className="gap-1.5 h-9" onClick={onClear}>
              <RotateCcw className="size-3.5" /> Clear
            </Button>
            <Button size="sm" className="gap-1.5 h-9 shadow-sm" disabled={cartEmpty || processing} onClick={onRecord}>
              <CheckCircle2 className="size-3.5" /> {recordLabel}
              <ShortcutHint keys="Ctrl ⏎" className="ml-1.5 border-primary-foreground/30 bg-primary-foreground/20 text-primary-foreground" />
            </Button>
          </div>
        </div>

        {/* ── Row 2: the figures, so the outcome is readable before confirming ── */}
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-border pt-2.5">
          <PaymentSummary
            variant="inline"
            grandTotal={grandTotal}
            received={tender.received}
            applied={tender.applied}
            change={tender.change}
            advance={tender.advance}
            outstanding={tender.outstanding}
            documentLabel={documentLabel}
            hideTotal
          />

          {/* The excess only needs a decision when there is one. */}
          {onTenderOutcomeChange && (
            <PaymentOutcomeSelector
              grandTotal={grandTotal}
              amountPaid={amountPaid}
              outcome={tenderOutcome}
              onOutcomeChange={onTenderOutcomeChange}
              canHoldAdvance={canHoldAdvance}
            />
          )}
        </div>
      </div>
    </div>
  )
}
