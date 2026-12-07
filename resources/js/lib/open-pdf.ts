import axios from 'axios'
import { toast } from 'sonner'

/** Fetch a PDF that must be requested with a POST body (a selected id set). */
export async function fetchPdfPost(url: string, ids: number[], profileId?: number | null): Promise<Blob> {
  const response = await axios.post(
    url,
    profileId ? { ids, profile_id: profileId } : { ids },
    { responseType: 'blob' },
  )
  return response.data as Blob
}

/** Open a PDF blob in a new tab so the user can view and print it. */
export function openPdfBlob(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const opened = window.open(url, '_blank', 'noopener')

  // A blocked popup must not swallow the action silently: the blob URL cannot
  // be reopened later, so the user has to retry with popups allowed.
  if (!opened) {
    toast.error('Your browser blocked the document tab — allow popups for this site and try again.')
  }

  // Give the new tab time to load before releasing the object URL.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/**
 * Send a PDF blob straight to the print dialog.
 *
 * A bulk "Print" is a print, not a "open a tab and let the user press print
 * again". The blob is loaded into a hidden same-origin frame and its own print
 * dialog is invoked; the frame is torn down afterwards.
 */
export function printPdfBlob(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'

  const cleanup = () => {
    URL.revokeObjectURL(url)
    frame.remove()
  }

  frame.onload = () => {
    try {
      frame.contentWindow?.focus()
      frame.contentWindow?.print()
    } catch {
      toast.error('The document could not be sent to the printer — download it instead.')
    }
    // The print dialog is modal to the frame; give it time before tearing down.
    setTimeout(cleanup, 60_000)
  }

  frame.src = url
  document.body.appendChild(frame)
}
