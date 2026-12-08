export interface LatestRequest {
  id: number
  signal: AbortSignal
  /** False as soon as a newer request begins. */
  isLatest: () => boolean
}

/**
 * A tiny latest-request gate for search-as-you-type.
 *
 * Starting a request aborts the previous one and returns a handle that knows
 * whether it is still the newest. A browser may still deliver an aborted
 * response, so callers must check `isLatest()` before painting it.
 */
export function createLatestRequest() {
  let sequence = 0
  let controller: AbortController | null = null

  return {
    begin(): LatestRequest {
      controller?.abort()
      controller = new AbortController()
      const id = ++sequence

      return {
        id,
        signal: controller.signal,
        isLatest: () => id === sequence,
      }
    },
    cancel(): void {
      controller?.abort()
    },
  }
}
