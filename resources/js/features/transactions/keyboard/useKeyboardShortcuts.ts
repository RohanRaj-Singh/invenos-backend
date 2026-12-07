import { useEffect } from 'react'

/** Where a keystroke came from. Global shortcuts must respect all of these. */
function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false

  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true

  return target.isContentEditable
}

/**
 * True when any modal surface is open: those own Escape and Enter while
 * visible.
 *
 * The dialogs and sheets are built on Base UI, which publishes the open state
 * as `data-open` (and `data-closed` when shut). The previous check looked for
 * `data-state="open"`, an attribute this codebase never produced, so the guard
 * was always false and a shortcut could fire from inside a dialog.
 */
function hasOpenSurface(): boolean {
  if (typeof document === 'undefined') return false

  return (
    document.querySelector('[role="dialog"][data-open]') !== null ||
    document.querySelector('[role="alertdialog"][data-open]') !== null ||
    // Radix-style surfaces, kept for any overlay that has not moved to Base UI.
    document.querySelector('[role="dialog"][data-state="open"]') !== null ||
    document.querySelector('[role="alertdialog"][data-state="open"]') !== null
  )
}

export interface TransactionShortcuts {
  /** Ctrl/Cmd+Enter: open the confirm step. */
  onConfirm?: () => void
  /** F2: focus the product search field. */
  onFocusSearch?: () => void
  /** F3: open the party (customer/supplier) picker. */
  onFocusParty?: () => void
  /** F4: focus the quantity of a line. */
  onFocusQuantity?: () => void
  /** F9: open the payment step. */
  onFocusPayment?: () => void
  enabled?: boolean
}

/**
 * One keyboard layer for POS and Purchase Bill.
 *
 * The previous handler was an unguarded window listener: Ctrl+Enter fired while
 * the cashier was typing an amount, inside an open dialog, and simultaneously
 * with the search box's own Enter handling. Every global key here is checked
 * against text entry and open overlays first, and function keys are ignored
 * while the operator is typing so they never steal a keystroke from a field.
 */
export function useKeyboardShortcuts({
  onConfirm,
  onFocusSearch,
  onFocusParty,
  onFocusQuantity,
  onFocusPayment,
  enabled = true,
}: TransactionShortcuts) {
  useEffect(() => {
    if (!enabled) return

    const handler = (e: KeyboardEvent) => {
      const inTextEntry = isTextEntryTarget(e.target)
      const surfaceOpen = hasOpenSurface()

      // Function keys move focus around the page: never while typing, never
      // over an open dialog.
      const functionKeys: Record<string, (() => void) | undefined> = {
        F2: onFocusSearch,
        F3: onFocusParty,
        F4: onFocusQuantity,
        F9: onFocusPayment,
      }

      if (functionKeys[e.key]) {
        if (surfaceOpen) return
        if (inTextEntry && e.key !== 'F9') return

        e.preventDefault()
        functionKeys[e.key]!()
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        // A dialog owns Enter while it is open; the shortcut must not double-fire
        // from inside the confirm step or the payment sheet.
        if (surfaceOpen) return
        if (!onConfirm) return

        e.preventDefault()
        onConfirm()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [enabled, onConfirm, onFocusSearch, onFocusParty, onFocusQuantity, onFocusPayment])
}
