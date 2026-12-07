/**
 * The discount on a single transaction line.
 *
 * A line can be discounted by a percentage or by a flat rupee amount, in the
 * same way a whole bill can. Both are sent to the server, which recomputes and
 * clamps them; the frontend value is a request, never the authority.
 */
export type LineDiscountMode = 'pct' | 'flat'

export interface LineDiscount {
  mode: LineDiscountMode
  /** The typed value: a percentage, or a rupee amount. */
  value: number
}

export const NO_LINE_DISCOUNT: LineDiscount = { mode: 'pct', value: 0 }

export function isLineDiscounted(discount: LineDiscount | undefined): boolean {
  return !!discount && discount.value > 0
}

/**
 * The rupee amount a line discount takes off a line.
 *
 * The percentage and the flat amount are alternatives, so the cashier is never
 * applying both to one line at once — that would make "5% plus Rs 50" mean
 * something different on every screen.
 */
export function computeLineDiscountAmount(
  grossTotal: number,
  discount: LineDiscount | undefined,
): number {
  if (!discount || discount.value <= 0 || grossTotal <= 0) return 0

  if (discount.mode === 'pct') {
    return Math.min(Math.round(grossTotal * (Math.min(discount.value, 100) / 100)), grossTotal)
  }

  return Math.min(Math.round(discount.value * 100) / 100, grossTotal)
}

/** The line total after its discount, never negative. */
export function computeDiscountedLineTotal(
  grossTotal: number,
  discount: LineDiscount | undefined,
): number {
  return Math.max(0, Math.round((grossTotal - computeLineDiscountAmount(grossTotal, discount)) * 100) / 100)
}

/** What the discount is, for a compact cell. */
export function describeLineDiscount(discount: LineDiscount | undefined): string {
  if (!isLineDiscounted(discount)) return '—'
  return discount!.mode === 'pct' ? `${discount!.value}%` : `Rs ${discount!.value}`
}
