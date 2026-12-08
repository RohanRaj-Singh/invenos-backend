import { useMemo } from 'react'
import { type DocumentContext, pageRule } from '@/domain/printing/context'

interface PrintLayoutProps {
  /** The resolved document context: its paper size shapes the printed page. */
  document: DocumentContext
  children: React.ReactNode
  /** Preview mode keeps the paper visible on screen instead of full-bleed. */
  preview?: boolean
  /** Suppress the fixed running footer when several documents print together. */
  runningFooter?: boolean
}

/**
 * Document container.
 *
 * The `@page` rule comes from the resolved print profile, so the browser's
 * print dialog offers the paper the business actually loads — an 80 mm roll for
 * a receipt, A4 for an invoice — instead of whatever the last print job used.
 *
 * On screen the paper is drawn at its real width, so what the operator sees
 * before printing is the shape the printer receives: a narrow roll for a
 * receipt, a sheet for an invoice. A roll has no fixed height — the browser
 * grows the page with the content, the same behaviour the PDF engine reaches by
 * re-rendering a taller page.
 */
export default function PrintLayout({ document: ctx, children, preview = false, runningFooter = true }: PrintLayoutProps) {
  const printedAt = new Date().toLocaleString()
  const showPrintDate = ctx.config.visibility.show_print_date ?? false
  const isRoll = ctx.paper.kind === 'roll'

  const pageStyle = useMemo(() => ({ __html: pageRule(ctx.paper) }), [ctx.paper])

  return (
    <>
      <style dangerouslySetInnerHTML={pageStyle} />

      <div
        className={`print-paper ${isRoll ? 'paper-roll paper-thermal' : ''}`}
        style={{ width: `${ctx.paper.widthMm}mm`, maxWidth: '100%' }}
        data-preview={preview ? 'true' : undefined}
      >
        {children}
      </div>

      {showPrintDate && !isRoll && runningFooter && (
        <div className="print-only print-running-footer">
          {ctx.branding?.business_name ? `${ctx.branding.business_name} · ` : ''}Printed {printedAt}
        </div>
      )}
    </>
  )
}
