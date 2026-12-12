import { usePage } from '@inertiajs/react'
import PrintLayout from '@/features/printing/components/PrintLayout'
import DocumentBody, { variantForDocument } from '@/features/printing/components/DocumentBody'
import { printItemsFor } from '@/features/printing/items'
import PrintWorkspace from '@/features/printing/workspace/PrintWorkspace'
import type { PrintProfileChoice } from '@/features/printing/workspace/ProfileSelector'
import type { DocumentContext } from '@/domain/printing/context'

export default function StitchingOrderReceiptPage() {
  const { props } = usePage()
  const { order, document, profiles } = props as Record<string, any>
  const ctx = document as DocumentContext
  const o = order || {}
  const typeProfiles = (profiles ?? []) as PrintProfileChoice[]

  if (!order) return <div className="p-8 text-center text-gray-500">Order not found.</div>

  const title = ctx?.config?.text?.document_title || 'STITCHING ORDER'

  return (
    <PrintWorkspace
      document={ctx}
      title={title}
      documentNumber={o.order_number ?? ''}
      partyName={o.customer_name}
      date={o.order_date}
      status={o.payment_status}
      total={Number(o.total_amount ?? 0)}
      outstanding={Number(o.outstanding_balance ?? 0)}
      profiles={typeProfiles}
      profileSwitchUrl={`/stitching/orders/${o.id}/print`}
      pdfUrl={`/stitching/orders/${o.id}/pdf`}
      pdfFilename={`${o.order_number}.pdf`}
      whatsappNumber={o.customer_phone ?? null}
      backUrl={`/stitching/orders/${o.id}`}
    >
      <PrintLayout document={ctx}>
        <DocumentBody
          document={ctx}
          transaction={o}
          items={printItemsFor('stitching-receipt', o.items ?? [])}
          variant={variantForDocument(ctx)}
        />
      </PrintLayout>
    </PrintWorkspace>
  )
}
