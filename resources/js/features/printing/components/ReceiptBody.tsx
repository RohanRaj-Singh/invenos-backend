import { formatCurrency } from '@/lib/format'
import type { DocumentContext } from '@/domain/printing/context'

export interface ReceiptLine {
  name: string
  barcode?: string
  unit: string
  quantity: number
  unitPrice: number
  discountLabel?: string
  total: number
}

interface ReceiptBodyProps {
  ctx: DocumentContext
  /**
   * The transaction object in the shape both sample data and a real sale use:
   * invoice_number, date, created_at, customer{name,phone}, created_by,
   * subtotal, discount, grand_total, amount_tendered, amount_paid,
   * advance_amount, change_amount, outstanding_balance, payment_method,
   * payment_status, notes.
   */
  transaction: Record<string, any>
  items: ReceiptLine[]
}

/**
 * A thermal counter receipt's body.
 *
 * Mirrors the structure of documents/thermal-receipt.blade.php — centred
 * identity, dashed rules, name-over-price item blocks, TOTAL row, centred
 * footer, no signature block — so the workspace preview and the receipt print
 * page both look like the PDF the engine produces.
 */
export default function ReceiptBody({ ctx, transaction: t, items }: ReceiptBodyProps) {
  const v = ctx.config.visibility
  const show = (key: string, def = true) => (v as Record<string, boolean>)[key] ?? def
  const b = ctx.branding
  const logoWidth = ctx.config.branding.logo_width_mm

  return (
    <div>
      {/* Centred identity — the thermal PDF's head, not the sheet header. */}
      <div className="text-center">
        {show('show_business_logo') && b.business_logo && (
          <img
            src={b.business_logo}
            alt=""
            className="object-contain mx-auto mb-1"
            style={{ width: `${logoWidth}mm`, maxWidth: '90%', maxHeight: '28px' }}
          />
        )}
        {show('show_business_name') && <div className="text-[12px] font-bold">{b.business_name || 'Invenos'}</div>}
        {show('show_business_address') && b.address && <div className="text-[8px] text-muted-foreground">{b.address}</div>}
        {show('show_business_phone') && b.phone && <div className="text-[8px] text-muted-foreground">{b.phone}</div>}
        {show('show_tax_number') && b.tax_number && <div className="text-[8px] text-muted-foreground">NTN: {b.tax_number}</div>}
        <div className="border-t border-dashed my-1.5" />
        {show('show_header_text') && ctx.config.text.header_text && (
          <div className="text-[8px] text-muted-foreground">{ctx.config.text.header_text}</div>
        )}
      </div>

      <div className="border-t border-solid border-gray-900 my-1.5" />

      <div className="space-y-0.5">
        {show('show_document_number') && <ReceiptRow label="Receipt" value={t.invoice_number ?? '—'} strong />}
        {show('show_date') && t.date && <ReceiptRow label="Date" value={receiptDate(t.date)} />}
        {show('show_time') && t.created_at && <ReceiptRow label="Time" value={receiptTime(t.created_at)} />}
        {show('show_party_name') && (t.customer?.name || t.customer_name) && (
          <ReceiptRow label="Customer" value={t.customer?.name ?? t.customer_name} />
        )}
        {show('show_party_phone') && t.customer?.phone && <ReceiptRow label="Phone" value={t.customer.phone} />}
        {show('show_prepared_by') && t.created_by && <ReceiptRow label="Served by" value={t.created_by} />}
      </div>

      <div className="border-t border-solid border-gray-900 my-1.5" />

      <div className="space-y-1.5">
        {items.map((item, i) => (
          <div key={i}>
            <div className="font-bold break-words">{item.name}</div>
            {show('show_item_barcode', false) && item.barcode && (
              <div className="text-[7px] text-muted-foreground break-all">{item.barcode}</div>
            )}
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-gray-600">
                {item.quantity}
                {show('show_item_unit') ? ` ${item.unit}` : ''}
                {show('show_item_price') ? ` @ ${formatCurrency(item.unitPrice)}` : ''}
                {show('show_item_discount') && item.discountLabel ? ` −${item.discountLabel}` : ''}
              </span>
              <span className="font-bold whitespace-nowrap">{formatCurrency(item.total)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-solid border-gray-900 my-1.5" />

      <div className="space-y-0.5">
        {show('show_subtotal') && <ReceiptRow label="Subtotal" value={formatCurrency(t.subtotal ?? 0)} />}
        {show('show_discount') && (t.discount ?? 0) > 0 && (
          <ReceiptRow label="Discount" value={`−${formatCurrency(t.discount ?? 0)}`} />
        )}
        {show('show_grand_total') && (
          <div className="flex items-baseline justify-between text-[11.5px] font-bold pt-0.5">
            <span>TOTAL</span>
            <span>{formatCurrency(t.grand_total ?? 0)}</span>
          </div>
        )}
        {show('show_amount_tendered') && (t.amount_tendered ?? 0) > 0 && (
          <ReceiptRow label="Tendered" value={formatCurrency(t.amount_tendered ?? 0)} />
        )}
        {show('show_amount_applied') && <ReceiptRow label="Paid" value={formatCurrency(t.amount_paid ?? 0)} />}
        {show('show_advance') && (t.advance_amount ?? 0) > 0 && (
          <ReceiptRow label="Advance held" value={formatCurrency(t.advance_amount ?? 0)} />
        )}
        {show('show_change') && (t.change_amount ?? 0) > 0 && (
          <ReceiptRow label="Change" value={formatCurrency(t.change_amount ?? 0)} />
        )}
        {show('show_outstanding') && (t.outstanding_balance ?? 0) > 0 && (
          <ReceiptRow label="Outstanding" value={formatCurrency(t.outstanding_balance ?? 0)} strong />
        )}
        {show('show_payment_method') && t.payment_method && <ReceiptRow label="Method" value={capitalize(t.payment_method)} />}
        {show('show_payment_status') && <ReceiptRow label="Status" value={String(t.payment_status ?? '').toUpperCase()} />}
      </div>

      <div className="border-t border-dashed my-1.5" />

      {show('show_terms') && t.notes && <div className="text-[8px] text-muted-foreground">{t.notes}</div>}
      {show('show_footer_text') && ctx.config.text.footer_text && (
        <div className="text-[8px] text-muted-foreground text-center">{ctx.config.text.footer_text}</div>
      )}
      {show('show_terms') && ctx.config.text.terms && (
        <div className="text-[8px] text-muted-foreground">{ctx.config.text.terms}</div>
      )}
      {show('show_print_date', false) && (
        <div className="mt-1 text-center text-[8px] text-muted-foreground">Printed {receiptStamp()}</div>
      )}
      {/* No signature block: an 80 mm roll cannot fit one, and the PDF enforces that. */}
    </div>
  )
}

function receiptDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function receiptTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
}

function receiptStamp(): string {
  const now = new Date().toISOString()
  return `${receiptDate(now)}, ${receiptTime(now)}`
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}

export function ReceiptRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-1">
      <span className="text-muted-foreground">{label}</span>
      <span className={`${strong ? 'font-bold' : 'font-medium'} text-right`}>{value}</span>
    </div>
  )
}
