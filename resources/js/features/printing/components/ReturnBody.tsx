import { formatCurrency } from '@/lib/format'
import { type DocumentContext, visibilityOf } from '@/domain/printing/context'
import type { PrintItem } from './InvoiceItemsTable'

interface ReturnBodyProps {
  ctx: DocumentContext
  transaction: Record<string, any>
  items: PrintItem[]
}

/**
 * A sales or purchase return's line items and settlement totals.
 *
 * Mirrors the return PDF: no discount column (a return line carries its settled
 * total) and a refund row worded by direction. Shared with the settings preview
 * so the credit note on screen is the credit note that prints.
 */
export default function ReturnBody({ ctx, transaction: r, items }: ReturnBodyProps) {
  const v = visibilityOf(ctx)
  const show = (key: string, def = true) => v[key as keyof typeof v] ?? def
  const isSale = String(r.type ?? '').toUpperCase() === 'SALE'

  return (
    <>
      <table className="w-full border-collapse text-xs sm:text-sm mb-2">
        <thead>
          <tr className="border-b-2 border-gray-800">
            <th className="py-2 pr-1 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-8">#</th>
            <th className="py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500">Product</th>
            {show('show_item_unit') && <th className="hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20">Unit</th>}
            <th className="py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-16">Qty</th>
            {show('show_item_price') && <th className="py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20">Price</th>}
            <th className="py-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-24">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.sr} className="border-b border-gray-200 avoid-break">
              <td className="py-1.5 sm:py-2 pr-1 text-gray-500 align-top">{item.sr}</td>
              <td className="py-1.5 sm:py-2 pr-2 text-gray-900 align-top" style={{ wordBreak: 'break-word' }}>{item.name}</td>
              {show('show_item_unit') && (
                <td className="hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top">
                  {item.unit}
                </td>
              )}
              <td className="py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums">{item.quantity}</td>
              {show('show_item_price') && (
                <td className="py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums">{formatCurrency(item.unitPrice)}</td>
              )}
              <td className="py-1.5 sm:py-2 text-right text-gray-900 font-semibold align-top tabular-nums">{formatCurrency(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6">
        <table className="w-72 ml-auto border-collapse text-sm">
          <tbody>
            {show('show_subtotal') && (
              <tr>
                <td className="py-1 pr-4 text-gray-600 text-right">Subtotal</td>
                <td className="py-1 text-right font-medium text-gray-900 tabular-nums">{formatCurrency(r.subtotal || 0)}</td>
              </tr>
            )}
            {show('show_discount') && (r.discount || 0) > 0 && (
              <tr>
                <td className="py-1 pr-4 text-gray-600 text-right">Discount</td>
                <td className="py-1 text-right font-medium text-red-600 tabular-nums">-{formatCurrency(r.discount || 0)}</td>
              </tr>
            )}
            {show('show_grand_total') && (
              <tr className="border-t-2 border-gray-800">
                <td className="py-2 pr-4 text-gray-800 font-bold text-right">Grand Total</td>
                <td className="py-2 text-right font-bold text-gray-900 tabular-nums">{formatCurrency(r.grand_total || 0)}</td>
              </tr>
            )}
            {show('show_amount_applied') && (r.refund_amount || 0) > 0 && (
              <tr>
                <td className="py-1 pr-4 text-gray-600 text-right">Refund {isSale ? 'to Customer' : 'from Supplier'}</td>
                <td className="py-1 text-right font-medium text-gray-900 tabular-nums">
                  {formatCurrency(r.refund_amount)}
                  {r.refund_method && <span className="text-gray-400 text-xs"> ({r.refund_method})</span>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
