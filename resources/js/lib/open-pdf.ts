import axios from 'axios'

/** Fetch a PDF that must be requested with a POST body (a selected id set). */
export async function fetchPdfPost(url: string, ids: number[]): Promise<Blob> {
  const response = await axios.post(url, { ids }, { responseType: 'blob' })
  return response.data as Blob
}

/** Open a PDF blob in a new tab so the user can view and print it. */
export function openPdfBlob(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener')

  // Give the new tab time to load before releasing the object URL.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
