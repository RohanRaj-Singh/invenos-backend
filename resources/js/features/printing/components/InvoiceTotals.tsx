import { formatCurrency } from '@/lib/format'
import { type DocumentContext, visibilityOf } from '@/domain/printing/context'

interface InvoiceTotalsProps {
  subtotal: number
  discount: number
  grandTotal: number
  amountPaid: number
  outstanding: number
  paymentStatus: string
  paymentMethod?: string
  /**
   * Cash handed over. Shown separately from `amountPaid` because only the
   * applied amount settles the bill — an Rs 10,000 tender on an Rs 8,000
   * invoice is not an Rs 10,000 payment.
   */
  amountTendered?: number
  /** Cash held on the party's account instead of being handed back. */
  advance?: number
  /** Cash handed back to the customer. */
  change?: number
  document: DocumentContext
}

/** Totals section — line visibility controlled by the print profile. */
export default function InvoiceTotals({
  subtotal, discount, grandTotal, amountPaid, outstanding, paymentStatus, paymentMethod,
  amountTendered = 0, advance = 0, change = 0, document,
}: InvoiceTotalsProps) {
  const v = visibilityOf(document)
  const show = (key: string, def = true) => v[key as keyof typeof v] ?? def

  return (
    <div className="mt-6">
      <table className="w-72 ml-auto border-collapse text-sm">
        <tbody>
          {show('show_subtotal') && (
            <tr>
              <td className="py-1 pr-4 text-gray-600 text-right">Subtotal</td>
              <td className="py-1 text-right font-medium text-gray-900 w-28 tabular-nums">{formatCurrency(subtotal)}</td>
            </tr>
          )}
          {show('show_discount') && discount > 0 && (
            <tr>
              <td className="py-1 pr-4 text-gray-600 text-right">Discount</td>
              <td className="py-1 text-right font-medium text-red-600 tabular-nums">-{formatCurrency(discount)}</td>
            </tr>
          )}
          {show('show_grand_total') && (
            <tr className="border-t-2 border-gray-800">
              <td className="py-2 pr-4 text-gray-800 font-bold text-right">Grand Total</td>
              <td className="py-2 text-right font-bold text-gray-900 tabular-nums">{formatCurrency(grandTotal)}</td>
            </tr>
          )}
          {show('show_amount_tendered') && amountTendered > 0 && (
            <tr>
              <td className="py-1 pr-4 text-gray-600 text-right">Amount Tendered</td>
              <td className="py-1 text-right font-medium text-gray-900 tabular-nums">{formatCurrency(amountTendered)}</td>
            </tr>
          )}
          {show('show_amount_applied') && (
            <tr>
              <td className="py-1 pr-4 text-gray-600 text-right">Amount Applied</td>
              <td className="py-1 text-right font-medium text-gray-900 tabular-nums">{formatCurrency(amountPaid)}</td>
            </tr>
          )}
          {show('show_advance') && advance > 0 && (
            <tr>
              <td className="py-1 pr-4 text-gray-600 text-right">Advance Held</td>
              <td className="py-1 text-right font-semibold text-blue-700 tabular-nums">{formatCurrency(advance)}</td>
            </tr>
          )}
          {show('show_change') && change > 0 && (
            <tr>
              <td className="py-1 pr-4 text-gray-600 text-right">Change Returned</td>
              <td className="py-1 text-right font-semibold text-emerald-700 tabular-nums">{formatCurrency(change)}</td>
            </tr>
          )}
          {show('show_outstanding') && outstanding > 0 && (
            <tr>
              <td className="py-1 pr-4 text-gray-600 text-right">Outstanding</td>
              <td className="py-1 text-right font-semibold text-amber-700 tabular-nums">{formatCurrency(outstanding)}</td>
            </tr>
          )}
          {(show('show_payment_status') || show('show_payment_method')) && (
            <tr className="border-t border-gray-300">
              <td colSpan={2} className="py-1 text-right">
                <div className="space-x-2">
                  {show('show_payment_status') && (
                    <span className="text-xs font-medium text-gray-600 capitalize">{paymentStatus}</span>
                  )}
                  {show('show_payment_method') && paymentMethod && (
                    <span className="text-xs text-gray-400">via {paymentMethod}</span>
                  )}
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
