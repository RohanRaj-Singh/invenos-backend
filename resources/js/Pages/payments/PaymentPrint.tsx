import { usePage } from '@inertiajs/react'
import PrintLayout from '@/features/printing/components/PrintLayout'
import DocumentBody from '@/features/printing/components/DocumentBody'
import PrintWorkspace from '@/features/printing/workspace/PrintWorkspace'
import type { PrintProfileChoice } from '@/features/printing/workspace/ProfileSelector'
import type { DocumentContext } from '@/domain/printing/context'

export default function PaymentPrintPage() {
  const { props } = usePage()
  const { payment, document, profiles } = props as Record<string, any>
  const ctx = document as DocumentContext
  const p = payment || {}
  const typeProfiles = (profiles ?? []) as PrintProfileChoice[]

  if (!payment) return <div className="p-8 text-center text-gray-500">Payment not found.</div>

  const title = p.direction === 'in' ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER'

  return (
    <PrintWorkspace
      document={ctx}
      title={title}
      documentNumber={p.reference ?? ''}
      partyName={p.contact?.name}
      date={p.date}
      status={p.direction === 'in' ? 'Money in' : 'Money out'}
      total={p.amount || 0}
      outstanding={0}
      profiles={typeProfiles}
      profileSwitchUrl={`/payments/print/receipt/${p.id}`}
      pdfUrl={`/payments/${p.id}/pdf`}
      pdfFilename={`${p.reference}.pdf`}
      backUrl="/payments"
    >
      <PrintLayout document={ctx}>
        <DocumentBody document={ctx} transaction={p} items={[]} variant="payment" />
      </PrintLayout>
    </PrintWorkspace>
  )
}
