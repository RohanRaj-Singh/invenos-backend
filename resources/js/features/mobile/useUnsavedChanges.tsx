import { useCallback, useEffect, useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import type { PendingVisit } from '@inertiajs/core'
import { ConfirmSheet } from './ConfirmSheet'
import {
  createDiscardController,
  shouldProtectNavigation,
  type DiscardController,
} from './unsaved-changes-core'

export interface UnsavedChangesOptions {
  /** The workflow owns dirty detection and passes the result here. */
  isDirty: boolean
  enabled?: boolean
}

export interface UnsavedChangesResult {
  isConfirming: boolean
  /** Run `action` now when clean, or after confirmation when dirty. */
  requestAction: (action: () => void | Promise<void>) => void
  confirmDiscard: () => void
  cancelDiscard: () => void
}



function replayVisit(visit: PendingVisit): void {
  router.visit(visit.url, {
    method: visit.method,
    data: visit.data,
    headers: visit.headers,
    preserveScroll: visit.preserveScroll,
    preserveState: visit.preserveState,
    preserveUrl: visit.preserveUrl,
    replace: visit.replace,
    only: visit.only,
    except: visit.except,
    errorBag: visit.errorBag,
    forceFormData: visit.forceFormData,
    queryStringArrayFormat: visit.queryStringArrayFormat,
    async: visit.async,
    showProgress: visit.showProgress,
    prefetch: visit.prefetch,
    fresh: visit.fresh,
    reset: visit.reset,
    invalidateCacheTags: visit.invalidateCacheTags,
    viewTransition: visit.viewTransition,
  })
}

/**
 * Protect unsaved workflow state across Inertia visits, browser unload and
 * explicit workflow dismissal.
 *
 * Dirty state is supplied by the workflow; this hook never inspects inputs.
 * Confirmation is presented by UnsavedChangesConfirm (ConfirmSheet).
 */
export function useUnsavedChanges({
  isDirty,
  enabled = true,
}: UnsavedChangesOptions): UnsavedChangesResult {
  const dirtyRef = useRef(isDirty)
  dirtyRef.current = isDirty
  const enabledRef = useRef(enabled)
  enabledRef.current = enabled

  const controllerRef = useRef<DiscardController | null>(null)
  if (!controllerRef.current) controllerRef.current = createDiscardController()

  // One confirmed navigation must be allowed through without prompting again.
  const bypassRef = useRef(0)
  const [isConfirming, setIsConfirming] = useState(false)

  const requestAction = useCallback((action: () => void | Promise<void>) => {
    if (!enabledRef.current || !dirtyRef.current) {
      void action()
      return
    }
    if (controllerRef.current?.request(action)) setIsConfirming(true)
  }, [])

  const confirmDiscard = useCallback(() => {
    setIsConfirming(false)
    controllerRef.current?.confirm()
  }, [])

  const cancelDiscard = useCallback(() => {
    setIsConfirming(false)
    controllerRef.current?.cancel()
  }, [])

  // Browser-native guard for reload, tab close and typed URLs.
  useEffect(() => {
    if (!enabled || !isDirty) return

    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [enabled, isDirty])

  // Inertia visits (links and router calls). Back/Forward are deliberately not
  // handled here: Inertia 2.3 restores history entries in its popstate handler
  // without a router visit, and Chromium's Navigation API marks traversal
  // events non-cancelable. The unload guard above still protects reload/close.
  useEffect(() => {
    if (!enabled) return

    return router.on('before', (event) => {
      const visit = event.detail.visit
      if (
        !shouldProtectNavigation({
          enabled: enabledRef.current,
          dirty: dirtyRef.current,
          method: String(visit.method),
        })
      ) {
        return
      }

      if (bypassRef.current > 0) {
        bypassRef.current -= 1
        return
      }

      event.preventDefault()
      requestAction(() => {
        bypassRef.current += 1
        replayVisit(visit)
      })
    })
  }, [enabled, requestAction])

  return { isConfirming, requestAction, confirmDiscard, cancelDiscard }
}

export interface UnsavedChangesConfirmProps {
  changes: UnsavedChangesResult
  title?: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
}

/** The one confirmation presentation shared by all protected workflows. */
export function UnsavedChangesConfirm({
  changes,
  title = 'Discard unsaved changes?',
  description = 'Your changes will be lost if you leave this page.',
  confirmLabel = 'Discard changes',
  cancelLabel = 'Keep editing',
}: UnsavedChangesConfirmProps) {
  return (
    <ConfirmSheet
      open={changes.isConfirming}
      onOpenChange={(open) => {
        if (!open) changes.cancelDiscard()
      }}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      variant="destructive"
      onConfirm={changes.confirmDiscard}
    />
  )
}
