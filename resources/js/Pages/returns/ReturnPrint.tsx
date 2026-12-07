import { usePage } from '@inertiajs/react'
import PrintLayout from '@/features/printing/components/PrintLayout'
import DocumentBody from '@/features/printing/components/DocumentBody'
import { printItemsFor } from '@/features/printing/items'
import PrintWorkspace from '@/features/printing/workspace/PrintWorkspace'
import type { PrintProfileChoice } from '@/features/printing/workspace/ProfileSelector'
import type { DocumentContext } from '@/domain/printing/context'

/**
 * A sales or purchase return's print surface.
 *
 * Both return families share this page: the record's own type decides the
 * labels (customer credit note vs supplier debit note), and the type's print
 * profile decides the paper and the visibility settings.
 */
export default function ReturnPrintPage() {
  const { props } = usePage()
  const { return: raw, document, profiles } = props as Record<string, any>
  const ctx = document as DocumentContext
  const r = raw || {}
  const typeProfiles = (profiles ?? []) as PrintProfileChoice[]

  if (!raw) return <div className="p-8 text-center text-gray-500">Return not found.</div>

  const isSale = String(r.type).toUpperCase() === 'SALE'
  const fallbackTitle = isSale ? 'SALES RETURN' : 'PURCHASE RETURN'
  const title = ctx?.config?.text?.document_title || ctx?.branding?.document_title || fallbackTitle
  const party = r.contact || {}
  const items = printItemsFor(isSale ? 'sale-return' : 'purchase-return', r.items || [])

  return (
    <PrintWorkspace
      document={ctx}
      title={title}
      documentNumber={r.return_number ?? ''}
      partyName={party.name}
      date={r.return_date ?? r.date}
      status={r.status}
      total={r.grand_total || 0}
      outstanding={0}
      profiles={typeProfiles}
      profileSwitchUrl={`/returns/${r.id}/print`}
      pdfUrl={`/returns/${r.id}/pdf`}
      pdfFilename={`${r.return_number}.pdf`}
      backUrl={`/returns/${r.id}`}
    >
      <PrintLayout document={ctx}>
        <DocumentBody document={ctx} transaction={r} items={items} variant="return" />
      </PrintLayout>
    </PrintWorkspace>
  )
}
