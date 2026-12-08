import { usePage } from '@inertiajs/react'
import PrintLayout from '@/features/printing/components/PrintLayout'
import DocumentBody from '@/features/printing/components/DocumentBody'
import { printItemsFor } from '@/features/printing/items'
import BatchPrintView from '@/features/printing/workspace/BatchPrintView'
import type { PrintProfileChoice } from '@/features/printing/workspace/ProfileSelector'
import type { DocumentContext } from '@/domain/printing/context'

export default function PurchaseBulkPrintPage() {
  const { props } = usePage()
  const { documents = [], preview, printDocuments = [], document, profiles = [], ids = [], total = 0, pdfEndpoint, backUrl } = props as Record<string, any>
  const ctx = document as DocumentContext
  const first = preview || {}
  const selectedIds = (ids as Array<number | string>).map(Number)

  const renderDocument = (transaction: any) => (
    <PrintLayout document={ctx} runningFooter={false}>
      <DocumentBody
        document={ctx}
        transaction={transaction}
        items={printItemsFor('purchase-bill', transaction.items || [])}
        variant="purchase"
      />
    </PrintLayout>
  )

  return (
    <BatchPrintView
      document={ctx}
      title={selectedIds.length === 1 ? 'Purchase bill' : 'Purchase bills'}
      documents={(documents as any[]).map((doc) => ({
        id: Number(doc.id),
        label: `${doc.number} · ${doc.party ?? 'Supplier'}`,
        total: Number(doc.total ?? 0),
      }))}
      ids={selectedIds}
      total={Number(total)}
      profiles={profiles as PrintProfileChoice[]}
      profileSwitchUrl="/purchases/bulk/print"
      pdfEndpoint={pdfEndpoint ?? '/purchases/bulk/pdf'}
      filename={`purchase-bills-${selectedIds.length}.pdf`}
      backUrl={backUrl ?? '/purchases'}
      previewLabel={first.invoice_ref}
      printDocuments={printDocuments as any[]}
      renderDocument={renderDocument}
    >
      {renderDocument(first)}
    </BatchPrintView>
  )
}
