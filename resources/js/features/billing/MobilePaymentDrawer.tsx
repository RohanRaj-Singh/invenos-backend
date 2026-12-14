import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { computeTenderSummary, resolveTendered, type TenderOutcome } from '@/domain/transactions/payment-domain'
import PaymentSummary from '@/features/transactions/payment/PaymentSummary'
import { PaymentOutcomeSelector } from '@/features/transactions/payment/PaymentOutcomeSelector'
import { MobileNumberInput } from '@/features/mobile'
import { PartyPicker, type PartyOption } from '@/features/transactions/party/PartyPicker'
import type { CreatedParty, PartyRole } from '@/features/transactions/party/InlinePartyForm'
import type { PaymentMethod } from '@/types'

interface MobilePaymentDrawerProps {
  open: boolean
  onClose: () => void
  /** Called when the user taps "Confirm" */
  onConfirm: () => void
  grandTotal: number
  amountPaid: string
  onAmountChange: (val: string) => void
  paymentMethod: PaymentMethod
  onMethodChange: (method: PaymentMethod) => void
  paymentMethods: { value: PaymentMethod; label: string }[]
  /** Label for the confirm button */
  confirmLabel?: string
  /** Additional footer content (Hold / Clear buttons) */
  footer?: React.ReactNode
  processing?: boolean
  /** True when an identifiable party is attached to the transaction. */
  partySelected?: boolean
  /** True when the user may record a 100% unpaid transaction. */
  canCredit?: boolean
  /** Noun for the summary/labels, e.g. "Sale" or "Purchase". */
  documentLabel?: string
  /** What to do with cash received beyond the bill. */
  tenderOutcome?: TenderOutcome
  onTenderOutcomeChange?: (outcome: TenderOutcome) => void
  /** Whether an advance may be held: it needs a customer to hold it against. */
  canHoldAdvance?: boolean
  /**
   * Party selection, offered inside the drawer only when a balance remains.
   *
   * The customer requirement is a consequence of the amount entered, not a
   * precondition for opening the drawer, so the picker lives here rather than
   * gating the Pay button.
   */
  parties?: PartyOption[]
  onPartySelect?: (party: PartyOption | null) => void
  onPartyCreated?: (party: CreatedParty) => void
  canCreateParty?: boolean
  partyRole?: PartyRole
  partyLabel?: string
}

const METHOD_COLORS: Record<string, string> = {
  cash: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400',
  card: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400',
  transfer: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400',
  easypaisa: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400',
  jazzcash: 'bg-green-50 text-green-700 border-green-200 dark:bg-emerald-500/10 dark:text-emerald-400',
}

/**
 * Slide-up payment drawer for mobile (< 640px).
 * Opens when user taps "Proceed to Payment".
 */
export default function MobilePaymentDrawer({
  open, onClose, onConfirm, grandTotal, amountPaid, onAmountChange,
  paymentMethod, onMethodChange, paymentMethods, confirmLabel, footer, processing = false,
  partySelected = true, canCredit = false, documentLabel = 'Sale',
  tenderOutcome = 'change', onTenderOutcomeChange, canHoldAdvance = false,
  parties, onPartySelect, onPartyCreated, canCreateParty = false,
  partyRole = 'customer', partyLabel = 'Customer',
}: MobilePaymentDrawerProps) {
  const tender = computeTenderSummary(
    resolveTendered(amountPaid, grandTotal),
    grandTotal,
    tenderOutcome,
  )
  const { received: paid, change, advance, outstanding } = tender
  const isCredit = grandTotal > 0 && tender.applied <= 0

  // Mirror the server rules (SaleService::create):
  //  - any outstanding balance needs an identifiable party;
  //  - recording nothing at all additionally needs the credit permission.
  // A party is only required when money is actually owed, so the reason and the
  // enabled state can never disagree (a zero total is always completable).
  const needsParty = outstanding > 0
  const blockedReason = needsParty && !partySelected
    ? `Select a ${documentLabel === 'Sale' ? 'customer' : 'supplier'} before leaving a balance`
    : isCredit && !canCredit && partySelected
      ? `You are not allowed to record a full credit ${documentLabel.toLowerCase()}`
      : null
  const canConfirm = blockedReason === null

  // The label states the outcome so a zero-payment is never mistaken for paid.
  const actionLabel = confirmLabel
    ?? (isCredit ? `Complete as Credit ${documentLabel}` : outstanding > 0 ? 'Complete with Balance' : `Complete ${documentLabel}`)

  if (!open) return null

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 bg-black/40" onClick={onClose} />

      {/* Drawer */}
      <div
        className={cn(
          'fixed bottom-0 left-0 right-0 z-50 bg-background rounded-t-2xl shadow-2xl',
          // The keyboard inset reduces the AVAILABLE HEIGHT. Applying it as a
          // margin alone shifted the whole drawer up without shrinking it, so the
          // header and the total ended up above the viewport where they could not
          // be scrolled back into view. It has to shrink the box as well.
          'max-h-[calc(85vh_-_var(--kb-inset))] max-h-[calc(85dvh_-_var(--kb-inset))] overflow-y-auto overscroll-contain',
          'pb-[var(--safe-bottom)]',
          // Lift clear of the on-screen keypad.
          'mb-[var(--kb-inset)]',
        )}
      >
        {/* Handle */}
        <div className="flex items-center justify-between sticky top-0 bg-background z-10 px-5 pt-3 pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-1 rounded-full bg-muted-foreground/20 mx-auto shrink-0" />
            <span className="text-sm font-semibold">Payment</span>
          </div>
          <button onClick={onClose} aria-label="Close payment" className="flex items-center justify-center size-11 rounded-md hover:bg-muted transition-colors">
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Grand total */}
          <div className="text-center">
            <div className="text-xs text-muted-foreground">Amount Due</div>
            <div className="text-2xl font-bold text-foreground tabular-nums">{formatCurrency(grandTotal)}</div>
          </div>

          {/* Payment method grid */}
          <div>
            <div className="block text-xs font-medium text-muted-foreground mb-2">Payment Method</div>
            <div className="grid grid-cols-3 gap-2">
              {paymentMethods.map((pm) => {
                const selected = paymentMethod === pm.value
                return (
                  <button
                    key={pm.value}
                    onClick={() => onMethodChange(pm.value)}
                    aria-pressed={selected}
                    className={cn(
                      'min-h-11 rounded-xl border px-2 py-2.5 text-center text-xs font-medium transition-all',
                      selected
                        ? `${METHOD_COLORS[pm.value] || 'bg-primary/10 text-primary border-primary'} ring-1 ring-inset`
                        : 'border-input text-muted-foreground hover:text-foreground hover:border-ring'
                    )}
                  >
                    {pm.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Every number the cashier must reconcile, in one place. The total
              row is hidden because the hero figure above already shows it. */}
          <PaymentSummary
            grandTotal={grandTotal}
            received={tender.received}
            applied={tender.applied}
            change={change}
            advance={advance}
            outstanding={outstanding}
            documentLabel={documentLabel}
            hideTotal
          />

          {/* Amount input */}
          <div>
            <div className="block text-xs font-medium text-muted-foreground mb-1.5">Amount Received</div>
            <MobileNumberInput
              id="mobile-payment-amount"
              value={amountPaid}
              onChange={onAmountChange}
              prefix="Rs."
              inputMode="decimal"
              placeholder="0"
            />

            {/* Quick amounts. "No Payment" is the credit action and needs permission. */}
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {([
                { label: 'Exact', value: String(grandTotal) },
                { label: 'Half', value: String(Math.ceil(grandTotal / 2)) },
                { label: 'No Payment', value: '0' },
              ] as const).map((option) => {
                const isZero = option.value === '0'
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => onAmountChange(option.value)}
                    disabled={isZero && !canCredit}
                    className={cn(
                      'min-h-11 rounded-lg border border-border py-2 text-xs font-medium transition-colors',
                      'hover:bg-muted disabled:pointer-events-none disabled:opacity-40',
                      String(paid) === option.value && 'bg-foreground text-background border-foreground',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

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

          {/* A balance needs someone to collect it from. This is a consequence
              of the amount entered, so it is asked here — after the cashier has
              seen what they are being asked for — and never as a precondition
              for opening the drawer. */}
          {needsParty && !partySelected && parties && onPartySelect && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-500/5">
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                This {documentLabel.toLowerCase()} leaves a balance of{' '}
                <span className="font-semibold tabular-nums">{formatCurrency(outstanding)}</span>.
              </p>
              <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-400">
                Choose the {partyLabel.toLowerCase()} it will be collected from, or record it as credit.
              </p>
              <div className="mt-2">
                <PartyPicker
                  inline
                  role={partyRole}
                  value={null}
                  parties={parties}
                  onChange={onPartySelect}
                  onCreated={onPartyCreated ?? (() => {})}
                  canCreate={canCreateParty}
                  placeholder={`Select ${partyLabel.toLowerCase()}`}
                />
              </div>
            </div>
          )}

          {/* Why completion is blocked, stated plainly instead of a dead button. */}
          {blockedReason && (
            <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
              {blockedReason}
            </p>
          )}

          {/* Confirm + Footer */}
          <Button
            onClick={onConfirm}
            disabled={!canConfirm || processing}
            className="w-full h-12 text-base font-semibold shadow-sm rounded-xl"
          >
            {processing ? 'Processing...' : actionLabel}
          </Button>

          {footer && <div className="flex gap-2">{footer}</div>}
        </div>
      </div>
    </>
  )
}
