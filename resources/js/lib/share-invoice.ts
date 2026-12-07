import { toast } from 'sonner'
import { whatsappUrl } from '@/lib/whatsapp'

export interface ShareInvoiceOptions {
  /** Authenticated PDF route, e.g. `/sales/12/pdf`. */
  pdfUrl: string
  /** Filename used when the PDF has to be downloaded. */
  filename: string
  /** Prefilled WhatsApp message (invoice reference + totals only). */
  message: string
  /** Backend-normalized WhatsApp destination. Null opens the WhatsApp chat picker. */
  whatsappNumber?: string | null
}

export type ShareOutcome = 'shared' | 'shared-text' | 'cancelled' | 'fallback' | 'failed'

/**
 * Whether this browser can hand a file to the operating system's share sheet.
 *
 * Deliberately asks the browser what it can do rather than what it is: Edge and
 * Chrome on Windows both open the native Windows Share panel, Chrome on Android
 * and Safari on iOS open their own sheets, and Firefox on desktop has no
 * `navigator.share` at all. A user-agent check would send Edge and Chrome down
 * the download fallback despite the panel working.
 *
 * `isSecureContext` is part of the Web Share contract — `navigator.share` is
 * simply absent over plain HTTP, so the check is belt-and-braces.
 */
export function canShareFiles(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    typeof window !== 'undefined' &&
    window.isSecureContext
  )
}

/** True when the browser can share this particular file. */
export function canShareThisFile(file: File): boolean {
  return canShareFiles() && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/** True when the browser can share text but not necessarily files. */
function canShareText(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ text: 'probe' })
  )
}

/** Trigger a real browser download for a URL the server generated. */
function downloadUrl(url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/** Trigger a download from an already-fetched blob, so the PDF is not fetched twice. */
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoke on the next tick: revoking immediately can cancel the download.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * Hand an already-built PDF file to the OS share sheet.
 *
 * The ladder, most specific first:
 *
 * 1. the browser can share this file — native sheet, WhatsApp among the targets
 * 2. it can share text but not files — the message goes to the sheet, and the
 *    caller's `onFallback` still runs so the document is not lost
 * 3. neither — download plus the WhatsApp chat, as before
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
  const fallback = () => {
    onFallback()
    window.open(whatsappUrl(whatsappNumber, message), '_blank', 'noopener')
    toast.success('Document downloaded. Attach the PDF in WhatsApp.', { duration: 6000 })
    return 'fallback' as const
  }

  if (!canShareFiles()) return fallback()

  // Ask about this actual file: a browser may support text sharing without
  // supporting files, and some reject particular MIME types.
  if (canShareThisFile(file)) {
    try {
      await navigator.share({ files: [file], text: message })
      return 'shared'
    } catch (error) {
      // AbortError means the user closed the sheet, and NotAllowedError means
      // they declined the permission prompt. Neither is a failure: do not
      // download a second copy or open a chat behind their back.
      if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'NotAllowedError')) {
        return 'cancelled'
      }

      return fallback()
    }
  }

  // Files are out, but the message alone may still be worth handing over.
  if (canShareText()) {
    try {
      await navigator.share({ text: message })
      onFallback()
      toast.success('Document downloaded. The message was shared without the attachment.', { duration: 6000 })
      return 'shared-text'
    } catch (error) {
      if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'NotAllowedError')) {
        return 'cancelled'
      }
    }
  }

  return fallback()
}

/**
 * Share a sale invoice, or a purchase document.
 *
 * The capability check decides whether the PDF is fetched at all. A browser
 * with no `navigator.share` (Firefox on desktop) never fetches, so the
 * fallback's download is the only request made.
 *
 * A deliberate cancel never triggers the fallback.
 */
export async function shareInvoice({
  pdfUrl,
  filename,
  message,
  whatsappNumber,
}: ShareInvoiceOptions): Promise<ShareOutcome> {
  const sharingSupported = canShareFiles()

  // Start the fetch inside the user gesture: iOS rejects share() if the File is
  // created after an await chain that broke user activation.
  const pdfRequest = sharingSupported ? fetch(pdfUrl, { credentials: 'same-origin' }) : null

  const fallback = () => {
    downloadUrl(pdfUrl)
    window.open(whatsappUrl(whatsappNumber, message), '_blank', 'noopener')
    toast.success('Invoice downloaded. Attach the PDF in WhatsApp.', { duration: 6000 })
    return 'fallback' as const
  }

  if (!sharingSupported || !pdfRequest) return fallback()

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

  let blob: Blob
  let file: File
  try {
    blob = await response.blob()
    file = new File([blob], filename, { type: 'application/pdf' })
  } catch {
    toast.error('Could not prepare the invoice file.')
    return 'failed'
  }

  return shareInvoiceFile({
    file,
    message,
    whatsappNumber,
    // Reuse the blob we already hold rather than fetching the PDF a second time.
    onFallback: () => downloadBlob(blob, filename),
  })
}
