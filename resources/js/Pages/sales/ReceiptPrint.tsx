import { usePage } from '@inertiajs/react'
import PrintLayout from '@/features/printing/components/PrintLayout'
import DocumentBody, { variantForDocument } from '@/features/printing/components/DocumentBody'
import { printItemsFor } from '@/features/printing/items'
import PrintWorkspace from '@/features/printing/workspace/PrintWorkspace'
import type { PrintProfileChoice } from '@/features/printing/workspace/ProfileSelector'
import type { DocumentContext } from '@/domain/printing/context'

/**
 * The POS receipt's print surface.
 *
 * A receipt is a thermal profile of the same sale document. The workspace
 * offers only receipt-capable profiles and carries the chosen one into the
 * receipt PDF and share action.
 */
export default function ReceiptPrintPage() {
  const { props } = usePage()
  const { sale, document, profiles } = props as Record<string, any>
  const ctx = document as DocumentContext
  const s = sale || {}
  const typeProfiles = (profiles ?? []) as PrintProfileChoice[]
  const customer = s.customer || {}

  if (!sale) return <div className="p-8 text-center text-gray-500">Sale not found.</div>

  const items = printItemsFor('sale-invoice', s.items || [])
  const title = ctx?.config?.text?.document_title || ctx?.branding?.document_title || 'RECEIPT'

  return (
    <PrintWorkspace
      document={ctx}
      title={title}
      documentNumber={s.invoice_number ?? ''}
      partyName={customer.name || s.customer_name}
      date={s.date}
      status={s.payment_status}
      total={s.grand_total || 0}
      outstanding={s.outstanding_balance || 0}
      profiles={typeProfiles}
      profileSwitchUrl={`/sales/${s.id}/receipt-print`}
      pdfUrl={`/sales/${s.id}/receipt-pdf`}
      pdfFilename={`${s.invoice_number}-receipt.pdf`}
      whatsappNumber={customer.whatsapp ?? null}
      backUrl={`/sales/${s.id}`}
    >
      <PrintLayout document={ctx}>
        <DocumentBody document={ctx} transaction={s} items={items} variant={variantForDocument(ctx)} />
      </PrintLayout>
    </PrintWorkspace>
  )
}
