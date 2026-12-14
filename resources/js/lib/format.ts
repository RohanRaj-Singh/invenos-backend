/** YYYY-MM-DD in the user's local calendar, never shifted by UTC. */
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

let currency = 'PKR'
let currencySymbol = 'Rs.'

export function configureFormatting(settings?: { business?: { currency?: string; currency_symbol?: string } } | null): void {
  currency = settings?.business?.currency || 'PKR'
  currencySymbol = settings?.business?.currency_symbol || 'Rs.'
}

export function formatCurrency(amount: number): string {
  // A fractional total is real money the operator must see: Rs 799.83 shown as
  // "Rs 800" hides a calculation problem instead of surfacing it. Whole
  // amounts keep the historic no-decimals look.
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100
  const fractional = Math.abs(rounded - Math.round(rounded)) > 1e-9

  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency,
    minimumFractionDigits: fractional ? 2 : 0,
    maximumFractionDigits: fractional ? 2 : 0,
  }).format(rounded)
}

/**
 * The price of a single unit.
 *
 * Per-unit prices can legitimately be fractional — a gram of an Rs 800/kg
 * product is Rs 0.80 — and rounding them to whole rupees makes the price and
 * the line total look like they disagree (1 000 g at "Rs 1" is not Rs 800).
 */
export function formatUnitPrice(amount: number): string {
  const rounded = Math.round((amount + Number.EPSILON) * 10000) / 10000
  const fractional = Math.abs(rounded - Math.round(rounded)) > 1e-9

  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency,
    minimumFractionDigits: fractional ? 2 : 0,
    // Small units can be worth a fraction of a paisa; keep enough precision
    // that the price is not rounded to zero.
    maximumFractionDigits: fractional ? (Math.abs(rounded) < 0.01 ? 4 : 2) : 0,
  }).format(rounded)
}

export function formatCurrencyShort(amount: number): string {
  return `${currencySymbol} ${amount.toLocaleString()}`
}

/**
 * Format a date string (YYYY-MM-DD or ISO) for display.
 * E.g. "2026-07-29" → "29 Jul 2026"
 */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '—'
  try {
    const d = new Date(date)
    if (isNaN(d.getTime())) return date
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return date
  }
}

/**
 * Format a datetime string for display with time.
 * E.g. "2026-07-29T14:30:00.000Z" → "29 Jul 2026, 2:30 PM"
 */
export function formatDateTime(date: string | null | undefined): string {
  if (!date) return '—'
  try {
    const d = new Date(date)
    if (isNaN(d.getTime())) return date
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return date
  }
}
