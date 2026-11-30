import { toast } from 'sonner'
import { whatsappUrl } from '@/lib/whatsapp'

export interface ShareInvoiceOptions {
  /** Authenticated PDF route, e.g. `/sales/12/pdf`. */
  pdfUrl: string
  /** Filename used when the PDF has to be downloaded. */
  filename: string
  /** Prefilled WhatsApp message (invoice reference + totals only). */
  message: string
  /** Backend-normalized destination. Null opens the WhatsApp chat picker. */
  whatsappNumber?: string | null
}

export type ShareOutcome = 'shared' | 'cancelled' | 'fallback' | 'failed'

/**
 * Chrome throws AbortError both when the user closes the share sheet and when
 * the desktop share sheet has no handler, so the two cannot be told apart after
 * the fact. Detect the platform first instead of guessing.
 *
 * iPads report a Mac user agent, which is why touch points are checked too.
 */
function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false

  const ua = navigator.userAgent
  if (/android|iphone|ipod/i.test(ua)) return true

  return /ipad|macintosh/i.test(ua) && navigator.maxTouchPoints > 1
}

/** Trigger a real browser download using the filename the server sends. */
function download(url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/**
 * Hand an already-built PDF file to the OS share sheet, falling back to a
 * download plus the WhatsApp chat.
 *
 * `onFallback` lets the caller download the document itself (a POST-built blob
 * cannot be re-fetched with a plain URL).
 */
export async function shareInvoiceFile({
  file,
  message,
  whatsappNumber,
  onFallback,
}: {
  file: File
  message: string
  whatsappNumber?: string | null
  onFallback: () => void
}): Promise<ShareOutcome> {
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    window.isSecureContext &&
    isMobileDevice()

  const fallback = () => {
    onFallback()
    window.open(whatsappUrl(whatsappNumber, message), '_blank', 'noopener')
    toast.success('Document downloaded. Attach the PDF in WhatsApp.', { duration: 6000 })
    return 'fallback' as const
  }

  if (!canShareFiles) return fallback()

  if (!navigator.canShare({ files: [file] })) return fallback()

  try {
    await navigator.share({ files: [file], text: message })
    return 'shared'
  } catch (error) {
    // An AbortError means the user closed the sheet. Do not download a second
    // copy or open a chat behind their back.
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'

    return fallback()
  }
}

/**
 * Share a sale invoice through WhatsApp.
 *
 * Mobile: hand the real PDF to the OS share sheet so WhatsApp opens with the
 * file attached. Desktop or unsupported browsers: download the PDF and open the
 * customer's chat. A deliberate cancel never triggers the fallback.
 */
export async function shareInvoice({
  pdfUrl,
  filename,
  message,
  whatsappNumber,
}: ShareInvoiceOptions): Promise<ShareOutcome> {
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    window.isSecureContext &&
    isMobileDevice()

  // Start the fetch inside the user gesture: iOS rejects share() if the File is
  // created after an await chain that broke user activation.
  const pdfRequest = canShareFiles ? fetch(pdfUrl, { credentials: 'same-origin' }) : null

  const fallback = () => {
    download(pdfUrl)
    window.open(whatsappUrl(whatsappNumber, message), '_blank', 'noopener')
    toast.success('Invoice downloaded. Attach the PDF in WhatsApp.', { duration: 6000 })
    return 'fallback' as const
  }

  if (!canShareFiles || !pdfRequest) return fallback()

  let response: Response
  try {
    response = await pdfRequest
  } catch {
    toast.error('Could not reach the server. Check your connection.')
    return 'failed'
  }

  if (response.status === 401 || response.status === 403) {
    toast.error('You do not have permission to share this invoice.')
    return 'failed'
  }

  if (!response.ok) {
    toast.error('The invoice could not be generated.')
    return 'failed'
  }

  let file: File
  try {
    const blob = await response.blob()
    file = new File([blob], filename, { type: 'application/pdf' })
  } catch {
    toast.error('Could not prepare the invoice file.')
    return 'failed'
  }

  return shareInvoiceFile({ file, message, whatsappNumber, onFallback: () => download(pdfUrl) })
}
