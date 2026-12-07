/**
 * The resolved document context, shared by every renderer.
 *
 * The server's DocumentRenderService resolves one context per document: which
 * profile, which paper, which layout, what to show and whose identity to print.
 * React print pages and the settings preview consume it here instead of reading
 * raw settings — so the browser print, the PDF and the preview all agree.
 *
 * The shape mirrors the PHP `DocumentRenderService::resolve()` return value.
 */

export interface DocumentVisibility {
  // Business identity
  show_business_logo: boolean
  show_business_name: boolean
  show_business_address: boolean
  show_business_phone: boolean
  show_business_email: boolean
  show_business_website: boolean
  show_tax_number: boolean
  // Transaction
  show_document_number: boolean
  show_date: boolean
  show_time: boolean
  show_party_name: boolean
  show_party_phone: boolean
  show_party_address: boolean
  show_prepared_by: boolean
  show_payment_status: boolean
  show_payment_method: boolean
  // Line items
  show_item_sku: boolean
  show_item_barcode: boolean
  show_item_unit: boolean
  show_item_discount: boolean
  show_item_price: boolean
  // Financial summary
  show_subtotal: boolean
  show_discount: boolean
  show_grand_total: boolean
  show_amount_tendered: boolean
  show_amount_applied: boolean
  show_advance: boolean
  show_change: boolean
  show_outstanding: boolean
  // Footer
  show_header_text: boolean
  show_footer_text: boolean
  show_terms: boolean
  show_signatures: boolean
  show_print_date: boolean
}

export interface DocumentBranding {
  business_name?: string
  address?: string
  phone?: string
  email?: string
  website?: string
  tax_number?: string
  business_logo?: string
  document_title?: string
  [key: string]: unknown
}

export interface PaperFormat {
  id: string
  label: string
  kind: 'sheet' | 'roll'
  widthMm: number
  heightMm: number | null
}

export interface DocumentText {
  document_title: string | null
  header_text: string | null
  footer_text: string | null
  terms: string | null
}

export interface DocumentContext {
  document_type: string
  profile_id: number | null
  profile_name: string
  paper: PaperFormat
  layout: 'classic' | 'compact' | 'thermal'
  config: {
    visibility: Partial<DocumentVisibility>
    branding: { logo_width_mm: number; logo_align: 'left' | 'center' | 'right' }
    text: Partial<DocumentText>
  }
  branding: DocumentBranding
}

/**
 * Read a visibility flag. A missing key means the setting was never configured,
 * which is not the same as "hide it" — unknown settings stay on.
 */
export function visibilityOf(document: DocumentContext | undefined): Partial<DocumentVisibility> {
  return document?.config?.visibility ?? {}
}

/** The document heading: the profile's title, else the company's, else a default. */
export function documentTitle(document: DocumentContext | undefined, fallback: string): string {
  const fromProfile = document?.config?.text?.document_title?.trim()
  const fromBranding = document?.branding?.document_title?.trim()

  return fromProfile || fromBranding || fallback
}

/**
 * A `@page` rule for the browser's print dialog, from the resolved paper size.
 *
 * A roll has no fixed height: the browser grows the page with the content, the
 * same behaviour the PDF engine reaches by re-rendering a taller page.
 */
export function pageRule(paper: PaperFormat | undefined): string {
  if (!paper) return '@page { margin: 12mm; }'

  const height = paper.heightMm !== null ? `${paper.heightMm}mm` : 'auto'

  return `@page { size: ${paper.widthMm}mm ${height}; margin: ${paper.kind === 'roll' ? '3mm' : '10mm'}; }`
}
