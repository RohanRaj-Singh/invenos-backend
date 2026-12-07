import { type DocumentContext, visibilityOf } from '@/domain/printing/context'

interface InvoiceFooterProps {
  notes?: string | null
  document: DocumentContext
  /**
   * The document's own number. When provided, the footer closes with the
   * business name and that number — the same identity line the PDF draws.
   * Returns and payments omit it, as their PDFs do.
   */
  documentNumber?: string
}

/**
 * Footer — notes, thank-you message, terms and signatures.
 *
 * The header/footer/terms text can come from the profile's text settings; a
 * profile that has not set them falls back to whatever the company configured,
 * which is why the server resolves the final strings into the context.
 */
export default function InvoiceFooter({ notes, document, documentNumber }: InvoiceFooterProps) {
  const v = visibilityOf(document)
  const show = (key: string, def = true) => v[key as keyof typeof v] ?? def

  const headerText = document.config.text.header_text ?? ''
  const footerText = document.config.text.footer_text ?? ''
  const terms = document.config.text.terms ?? ''

  return (
    <div className="mt-8 pt-4 border-t border-gray-300 text-center">
      {show('show_terms') && notes && <p className="text-sm text-gray-600 mb-2 italic">{notes}</p>}

      {show('show_header_text') && headerText && (
        <p className="text-sm text-gray-500 font-medium">{headerText}</p>
      )}

      {show('show_footer_text') && footerText && (
        <p className="text-xs text-gray-400 mt-1 whitespace-pre-line">{footerText}</p>
      )}

      {show('show_terms') && terms && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">Terms &amp; Conditions</p>
          <p className="text-xs text-gray-500 whitespace-pre-line">{terms}</p>
        </div>
      )}

      {show('show_signatures', false) && (
        <div className="flex justify-between mt-6 text-xs text-gray-500">
          <div className="text-center">
            <div className="w-32 border-t border-gray-400 pt-1">Customer Signature</div>
          </div>
          <div className="text-center">
            <div className="w-32 border-t border-gray-400 pt-1">Authorized Signature</div>
          </div>
          <div className="text-center">
            <div className="w-32 border-t border-gray-400 pt-1">Received By</div>
          </div>
        </div>
      )}

      {documentNumber && (
        <p className="text-[10px] text-gray-400 mt-4">
          {document.branding.business_name || 'Invenos'}
          {show('show_document_number') ? ` · ${documentNumber}` : ''}
        </p>
      )}
    </div>
  )
}
