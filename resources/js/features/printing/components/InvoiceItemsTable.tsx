import { formatCurrency } from '@/lib/format'
import { type DocumentContext, visibilityOf } from '@/domain/printing/context'

export interface PrintItem {
  sr: number
  name: string
  /** Stock-keeping identifier, shown only when the profile asks for it. */
  sku?: string
  /** Supplier/retail barcode, shown only when the profile asks for it. */
  barcode?: string
  unit: string
  quantity: number
  unitPrice: number
  /** Pre-rendered discount, e.g. "5%" or "Rs 500". Empty means no discount. */
  discountLabel?: string
  total: number
}

interface InvoiceItemsTableProps {
  items: PrintItem[]
  document: DocumentContext
}

/** Items table with column visibility controlled by the print profile. */
export default function InvoiceItemsTable({ items, document }: InvoiceItemsTableProps) {
  if (items.length === 0) return null

  const v = visibilityOf(document)
  const show = (key: string, def = true) => v[key as keyof typeof v] ?? def
  const showSku = show('show_item_sku', false)
  const showBarcode = show('show_item_barcode', false)
  const showUnit = show('show_item_unit')
  const showPrice = show('show_item_price')
  const showDisc = show('show_item_discount')

  return (
    <div className="overflow-x-auto print:overflow-visible">
    <table className="w-full print:min-w-0 border-collapse text-xs sm:text-sm mb-2">
      <thead>
        <tr className="border-b-2 border-gray-800">
          <th className="py-2 pr-1 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-8">#</th>
          <th className="py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500" style={{width: showDisc ? '34%' : '44%'}}>Product</th>
          {showSku && <th className="hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20">SKU</th>}
          {showBarcode && <th className="hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-24">Barcode</th>}
          {showUnit && <th className="hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-14">Unit</th>}
          <th className="py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-16">Qty</th>
          {showPrice && <th className="py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20">Price</th>}
          {showDisc && <th className="hidden sm:table-cell print:table-cell py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-14">Disc</th>}
          <th className="py-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-22">Total</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.sr} className="border-b border-gray-200 avoid-break">
            <td className="py-1.5 sm:py-2 pr-1 text-gray-500 align-top">{item.sr}</td>
            <td className="py-1.5 sm:py-2 pr-2 text-gray-900 align-top" style={{wordBreak:'break-word'}}>{item.name}</td>
            {showSku && <td className="hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top">{item.sku || '—'}</td>}
            {showBarcode && (
              <td className="hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top" style={{wordBreak:'break-all'}}>
                {item.barcode || '—'}
              </td>
            )}
            {showUnit && <td className="hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top">{item.unit}</td>}
            <td className="py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums">{item.quantity}</td>
            {showPrice && <td className="py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums">{formatCurrency(item.unitPrice)}</td>}
            {showDisc && (
              <td className="hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-right text-gray-500 align-top tabular-nums">
                {item.discountLabel || '—'}
              </td>
            )}
            <td className={`py-1.5 sm:py-2 text-right text-gray-900 font-semibold align-top tabular-nums ${showDisc ? '' : 'w-24'}`}>
              {formatCurrency(item.total)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  )
}
