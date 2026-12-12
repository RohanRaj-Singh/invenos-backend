import type { PrintItem } from './components/InvoiceItemsTable'
import { formatCurrency } from '@/lib/format'

type Row = Record<string, any>

/**
 * One line-item mapping for every print surface.
 *
 * The settings preview, the browser print pages and the receipt page used to
 * shape items independently; a discount or a pack name could therefore differ
 * between them. The document type selects the branch, and every surface reads
 * the same result.
 */
export function printItemsFor(documentType: string, items: Row[]): PrintItem[] {
  if (documentType === 'payment-receipt') return []
  // A stitching receipt renders its own garment blocks with measurements.
  if (documentType === 'stitching-receipt') return []

  const isPurchaseBill = documentType === 'purchase-bill'
  const isReturn = documentType === 'sale-return' || documentType === 'purchase-return'

  return items.map((item, index) => {
    const base = {
      sr: index + 1,
      name: item.product_name ?? 'Item',
      sku: item.product?.sku || item.sku || '',
      barcode: item.product?.barcode || item.barcode || '',
      discountLabel: discountLabel(item),
    }

    if (isReturn) {
      return {
        ...base,
        unit: item.packaging_name || 'Unit',
        quantity: item.quantity ?? item.packaging_quantity ?? 0,
        unitPrice: item.unit_price ?? item.unit_cost ?? 0,
        total: item.total ?? item.total_cost ?? 0,
      }
    }

    if (isPurchaseBill) {
      return {
        ...base,
        // A purchase line is counted in purchase packs.
        unit: item.purchase_pack_name || item.base_unit_name || 'Unit',
        quantity: item.purchase_quantity ?? item.packaging_quantity ?? item.quantity ?? 0,
        unitPrice: item.unit_cost ?? item.unit_price ?? 0,
        total: item.total_cost ?? item.total ?? 0,
      }
    }

    const quantity = item.packaging_quantity ?? item.purchase_quantity ?? item.quantity ?? 0

    return {
      ...base,
      unit: item.packaging_name || item.purchase_pack_name || item.base_unit_name || 'Unit',
      quantity,
      unitPrice: item.unit_price ?? item.unit_cost ?? 0,
      total: item.total ?? (item.unit_price ?? 0) * quantity,
    }
  })
}

/** Matches the thermal PDF's discount line: a percentage or a money amount. */
function discountLabel(item: Row): string {
  const percent = Number(item.discount_pct ?? 0)
  if (percent > 0) return `${Math.round(percent * 100) / 100}%`

  const amount = Number(item.discount_amount ?? 0)
  return amount > 0 ? formatCurrency(amount) : ''
}
