import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { formatCurrency } from '@/lib/format'
import { fetchPdfPost, openPdfBlob } from '@/lib/open-pdf'
import { shareInvoiceFile } from '@/lib/share-invoice'
import type { DocumentContext } from '@/domain/printing/context'
import PrintWorkspace from './PrintWorkspace'
import type { PrintProfileChoice } from './ProfileSelector'

interface BatchDocument {
  id: number
  label: string
  meta?: string
  total?: number
}

interface BatchPrintViewProps {
  document: DocumentContext
  title: string
  documents: BatchDocument[]
  ids: number[]
  total: number
  profiles: PrintProfileChoice[]
  profileSwitchUrl: string
  pdfEndpoint: string
  filename: string
  backUrl: string
  previewLabel?: string
  /** Every selected transaction, in the order shown in the batch list. */
  printDocuments: any[]
  /** Renders one transaction with the same body the preview uses. */
  renderDocument: (transaction: any, index: number) => ReactNode
  children: ReactNode
}

/**
 * A batch surface built on the same workspace as a single document.
 *
 * The preview is the first selected document; Print, Download and Share act on
 * the whole selected set through the existing bulk PDF endpoint. Choosing a
 * profile reloads this page with the same ids and the new profile, so the
 * preview and the batch PDF stay in agreement without touching the default.
 */
export default function BatchPrintView({
  document, title, documents, ids, total, profiles, profileSwitchUrl,
  pdfEndpoint, filename, backUrl, previewLabel, printDocuments, renderDocument, children,
}: BatchPrintViewProps) {
  const [sharing, setSharing] = useState(false)
  const single = documents.length === 1

  const fetchPdf = () => fetchPdfPost(pdfEndpoint, ids, document.profile_id)

  const downloadAll = async () => {
    try {
      openPdfBlob(await fetchPdf())
    } catch {
      toast.error('Could not prepare the PDF.')
    }
  }

  const shareAll = async () => {
    if (sharing) return
    setSharing(true)

    try {
      const blob = await fetchPdf()
      const file = new File([blob], filename, { type: 'application/pdf' })

      await shareInvoiceFile({
        file,
        message: `*${title}*\n\n${documents.length} documents\nTotal: ${formatCurrency(total)}`,
        onFallback: () => openPdfBlob(file),
      })
    } catch {
      toast.error('Could not share the PDF.')
    } finally {
      setSharing(false)
    }
  }

  return (
    <>
      <PrintWorkspace
        document={document}
        title={title}
        documentNumber={`${documents.length} selected`}
        total={total}
        profiles={profiles}
        profileSwitchUrl={profileSwitchUrl}
        profileSwitchParams={{ ids }}
        backUrl={backUrl}
        printLabel={single ? 'Print' : 'Print all'}
        actions={{
          // The workspace preview is the first document; the rest are in the
          // print-only stack below, so browser printing covers the whole batch
          // with the same React body. No legacy PDF is involved.
          onPrint: () => window.print(),
          onDownload: downloadAll,
          onShare: shareAll,
          sharing,
        }}
        batch={{ count: documents.length, previewLabel, documents }}
      >
        {children}
      </PrintWorkspace>

      <div className="print-only" aria-hidden="true">
        {printDocuments.slice(1).map((transaction, index) => (
          <div
            key={String(transaction.id ?? index + 1)}
            style={{ breakBefore: 'page', pageBreakBefore: 'always' }}
          >
            {renderDocument(transaction, index + 1)}
          </div>
        ))}
      </div>
    </>
  )
}
