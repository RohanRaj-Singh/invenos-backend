import { usePage } from '@inertiajs/react'
import PrintLayout from '@/features/printing/components/PrintLayout'
import DocumentBody from '@/features/printing/components/DocumentBody'
import { printItemsFor } from '@/features/printing/items'
import PrintWorkspace from '@/features/printing/workspace/PrintWorkspace'
import type { PrintProfileChoice } from '@/features/printing/workspace/ProfileSelector'
import type { DocumentContext } from '@/domain/printing/context'

export default function PurchasePrintPage() {
  const { props } = usePage()
  const { purchase, document, profiles } = props as Record<string, any>
  const ctx = document as DocumentContext
  const p = purchase || {}
  const typeProfiles = (profiles ?? []) as PrintProfileChoice[]
  const supplier = p.supplier || {}

  if (!purchase) return <div className="p-8 text-center text-gray-500">Purchase not found.</div>

  const items = printItemsFor('purchase-bill', p.items || [])
  const title = ctx?.config?.text?.document_title || ctx?.branding?.document_title || 'PURCHASE BILL'

  return (
    <PrintWorkspace
      document={ctx}
      title={title}
      documentNumber={p.invoice_ref ?? ''}
      partyName={supplier.name || p.supplier_name}
      date={p.date}
      status={p.payment_status}
      total={p.total_amount || 0}
      outstanding={p.outstanding_balance || 0}
      profiles={typeProfiles}
      profileSwitchUrl={`/purchases/${p.id}/print`}
      pdfUrl={`/purchases/${p.id}/pdf`}
      pdfFilename={`${p.invoice_ref}.pdf`}
      whatsappNumber={supplier.whatsapp ?? null}
      backUrl={`/purchases/${p.id}`}
    >
      <PrintLayout document={ctx}>
        <DocumentBody document={ctx} transaction={p} items={items} variant="purchase" />
      </PrintLayout>
    </PrintWorkspace>
  )
}
