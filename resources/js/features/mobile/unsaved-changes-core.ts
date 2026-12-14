/**
 * Pure state for unsaved-changes protection.
 *
 * Dirty detection belongs to the workflow; this module only decides whether a
 * navigation should be protected and holds the one pending action while the
 * user decides.
 */

export function shouldProtectNavigation({
  enabled,
  dirty,
  method,
}: {
  enabled: boolean
  dirty: boolean
  method: string
}): boolean {
  if (!enabled || !dirty) return false
  // Non-GET visits are saves and mutations: blocking them would prevent the
  // very action that clears the dirty state.
  return method.toLowerCase() === 'get'
}

export interface DiscardController {
  /** Store an action. Returns false when one is already pending. */
  request: (action: () => void | Promise<void>) => boolean
  /** Run the pending action exactly once. Returns false when nothing was pending. */
  confirm: () => boolean
  cancel: () => void
  hasPending: () => boolean
}

export function createDiscardController(): DiscardController {
  let pending: (() => void | Promise<void>) | null = null

  return {
    request(action) {
      if (pending) return false
      pending = action
      return true
    },
    confirm() {
      const action = pending
      pending = null
      if (!action) return false
      void action()
      return true
    },
    cancel() {
      pending = null
    },
    hasPending() {
      return pending !== null
    },
  }
}
