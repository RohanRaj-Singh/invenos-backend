export function clampPaidAmount(rawPaid: number, grandTotal: number): number {
  return Math.min(rawPaid, grandTotal)
}

export function computeOutstanding(grandTotal: number, paidAmount: number): number {
  return Math.max(0, grandTotal - paidAmount)
}

export function computePaymentStatus(grandTotal: number, paidAmount: number): 'paid' | 'partial' {
  return computeOutstanding(grandTotal, paidAmount) === 0 ? 'paid' : 'partial'
}

export function computeChange(paid: number, grandTotal: number): number {
  return Math.max(0, paid - grandTotal)
}

export type PaymentDisplayState =
  | { type: 'change'; amount: number }
  | { type: 'outstanding'; amount: number }
  | { type: 'none' }

export function getPaymentDisplayState(paid: number, grandTotal: number): PaymentDisplayState {
  if (paid > grandTotal) {
    return { type: 'change', amount: paid - grandTotal }
  }
  if (paid > 0 && paid < grandTotal) {
    return { type: 'outstanding', amount: grandTotal - paid }
  }
  return { type: 'none' }
}

export interface TenderSummary {
  /** Cash the operator actually took in. */
  received: number
  /** Part of the received amount that settles the bill. */
  applied: number
  /** Handed back to the customer; never revenue. */
  change: number
  /** Held on account against a future bill; never revenue either. */
  advance: number
  /** Still owed after this payment. */
  outstanding: number
}

/**
 * What to do with money received beyond the bill.
 *
 * - `change`: hand the excess back to the customer.
 * - `advance`: keep it on the customer's account against a future bill.
 */
export type TenderOutcome = 'change' | 'advance'

/**
 * Read the amount field as a number. A non-numeric entry is zero.
 */
export function parseTendered(raw: string | null | undefined): number {
  const value = parseFloat(String(raw ?? ''))
  if (!Number.isFinite(value) || value <= 0) return 0
  return round2(value)
}

/**
 * The amount actually handed over.
 *
 * An empty field means "exactly the bill", which is what the amount input's
 * placeholder has always promised and what the average sale does. Every surface
 * must resolve it the same way: the drawer used to show a zero-received credit
 * sale for a blank field while the request recorded the full total.
 *
 * A deliberate zero stays zero (that is the credit action), so `'0'` and `0`
 * are never treated as blank.
 */
export function resolveTendered(raw: string | null | undefined, grandTotal: number): number {
  if (String(raw ?? '').trim() === '') {
    return round2(Math.max(0, grandTotal))
  }
  return parseTendered(raw)
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/**
 * Mirror of the server's tender arithmetic (SaleService / PurchaseService).
 * Only the applied amount settles the bill; change is returned and never
 * counted as a payment.
 *
 * The excess is either change (handed back) or an advance (held on account).
 * Both are never revenue: the bill is settled by `applied` alone.
 */
export function computeTenderSummary(
  received: number,
  grandTotal: number,
  outcome: TenderOutcome = 'change',
): TenderSummary {
  const safeReceived = Math.max(0, round2(received))
  const total = Math.max(0, grandTotal)
  const applied = round2(Math.min(safeReceived, total))
  const excess = round2(Math.max(0, safeReceived - total))

  const retainAsAdvance = outcome === 'advance' && total > 0

  return {
    received: safeReceived,
    applied,
    change: retainAsAdvance ? 0 : excess,
    advance: retainAsAdvance ? excess : 0,
    outstanding: round2(Math.max(0, total - applied)),
  }
}
