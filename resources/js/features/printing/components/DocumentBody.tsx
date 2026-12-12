import BusinessHeader from './BusinessHeader'
import DocumentMeta from './DocumentMeta'
import InvoiceItemsTable, { type PrintItem } from './InvoiceItemsTable'
import InvoiceTotals from './InvoiceTotals'
import InvoiceFooter from './InvoiceFooter'
import ReceiptBody from './ReceiptBody'
import PaymentBody from './PaymentBody'
import ReturnBody from './ReturnBody'
import StitchingBody from './StitchingBody'
import { type DocumentContext } from '@/domain/printing/context'

export type DocumentVariant = 'sale' | 'purchase' | 'return' | 'payment' | 'receipt' | 'stitching'

/**
 * The body shape for a resolved document.
 *
 * A sale on a thermal roll is a receipt even though its document type is still
 * Sales Invoice; the paper, not a separate POS Receipt entity, decides. A
 * stitching receipt keeps its own variant on every paper size because its
 * sheet and roll layouts are both stitching-specific.
 */
export function variantForDocument(ctx: DocumentContext): DocumentVariant {
  if (ctx.document_type === 'stitching-receipt') return 'stitching'
  if (ctx.document_type === 'payment-receipt') return 'payment'
  if (ctx.document_type === 'purchase-bill') return 'purchase'
  if (ctx.document_type === 'sale-return' || ctx.document_type === 'purchase-return') return 'return'
  if (ctx.paper.kind === 'roll' || ctx.layout === 'thermal') return 'receipt'
  return 'sale'
}

interface DocumentBodyProps {
  document: DocumentContext
  transaction: Record<string, any>
  items: PrintItem[]
  variant: DocumentVariant
  /** Tighter type scale for narrow paper (thermal or A5). */
  compact?: boolean
}

/**
 * The document body shared by every renderer.
 *
 * The print pages and the settings preview mount this one component, so a
 * visibility toggle, a prepared-by line or a refund row cannot appear on one
 * surface and vanish from the other. Paper and layout are already resolved by
 * the server into `document`; this component only chooses the right shape for
 * the document type.
 */
export default function DocumentBody({ document: ctx, transaction: tx, items, variant, compact = false }: DocumentBodyProps) {
  if (variant === 'stitching') {
    return <StitchingBody ctx={ctx} transaction={tx} />
  }

  if (variant === 'receipt') {
    return <ReceiptBody ctx={ctx} transaction={tx} items={items} />
  }

  const isRoll = ctx.paper.kind === 'roll'
  const isCompact = compact || isRoll || ctx.paper.widthMm < 150

  const isSale = variant === 'sale'
  const isPurchase = variant === 'purchase'
  const isReturn = variant === 'return'
  const isPayment = variant === 'payment'
  const isSaleReturn = isReturn && String(tx.type ?? '').toUpperCase() === 'SALE'

  const fallbackTitle = isSale
    ? 'SALE INVOICE'
    : isPurchase
      ? 'PURCHASE BILL'
      : isReturn
        ? (isSaleReturn ? 'SALES RETURN' : 'PURCHASE RETURN')
        : (String(tx.direction ?? 'in').toLowerCase() === 'in' ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER')

  const party = isSale ? (tx.customer || {}) : isPurchase ? (tx.supplier || {}) : (tx.contact || {})
  const partyLabel = isSale ? 'Customer' : isPurchase ? 'Supplier' : isReturn ? (isSaleReturn ? 'Customer' : 'Supplier') : 'Party'
  const partyFallback = isSale
    ? tx.customer_name
    : isPurchase
      ? tx.supplier_name
      : isSaleReturn
        ? 'Walk-in Customer'
        : undefined

  const number = isSale ? tx.invoice_number : isPurchase ? tx.invoice_ref : isReturn ? tx.return_number : tx.reference
  const numberLabel = isSale ? 'Invoice' : isPurchase ? 'Bill' : isReturn ? 'Return' : 'Reference'
  const date = isPayment || isSale || isPurchase ? tx.date : tx.return_date

  const preparedBy = isPayment
    ? (tx.collected_by?.name ?? tx.collected_by ?? tx.created_by)
    : tx.created_by
  const preparedByLabel = isPayment
    ? (String(tx.direction ?? 'in').toLowerCase() === 'in' ? 'Collected By' : 'Recorded By')
    : 'Prepared by'

  const notes = isReturn ? (tx.reason_note || tx.notes || null) : isPayment ? null : tx.notes

  return (
    <>
      <BusinessHeader document={ctx} fallbackTitle={fallbackTitle} compact={isCompact} />

      <DocumentMeta
        document={ctx}
        partyLabel={partyLabel}
        partyName={party.name}
        partyPhone={party.phone}
        partyAddress={party.address}
        partyFallback={partyFallback}
        numberLabel={numberLabel}
        number={number}
        date={date}
        createdAt={tx.created_at}
        paymentStatus={isSale || isPurchase ? tx.payment_status : undefined}
        status={isReturn ? tx.status : undefined}
        preparedBy={preparedBy}
        preparedByLabel={preparedByLabel}
      />

      {isPayment ? (
        <PaymentBody ctx={ctx} transaction={tx} compact={isCompact} />
      ) : isReturn ? (
        <ReturnBody ctx={ctx} transaction={tx} items={items} />
      ) : (
        <>
          <InvoiceItemsTable items={items} document={ctx} />
          <InvoiceTotals
            subtotal={tx.subtotal || 0}
            discount={tx.discount || 0}
            grandTotal={(isPurchase ? (tx.total_amount ?? tx.grand_total) : tx.grand_total) || 0}
            amountPaid={tx.amount_paid || 0}
            outstanding={tx.outstanding_balance || 0}
            amountTendered={tx.amount_tendered || 0}
            advance={tx.advance_amount || 0}
            change={tx.change_amount || 0}
            paymentStatus={tx.payment_status || 'unknown'}
            paymentMethod={tx.payment_method}
            document={ctx}
          />
        </>
      )}

      <InvoiceFooter
        notes={notes}
        document={ctx}
        documentNumber={isSale || isPurchase ? number : undefined}
      />
    </>
  )
}
