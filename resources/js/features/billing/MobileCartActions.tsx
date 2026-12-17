import { History, Percent, Pause, Trash2 } from 'lucide-react'
import { formatCurrency } from '@/lib/format'

interface MobileCartActionsProps {
  /** Current discount amount, used as the button label once non-zero. */
  discount: number
  onDiscount: () => void
  /** Omit to hide the hold action (sales only). */
  onHold?: () => void
  /** Omit to hide the held-sales list. */
  onHeld?: () => void
  heldCount?: number
  onClear: () => void
}

/**
 * Cart-level actions for the mobile checkout bar: discount, hold, clear.
 *
 * These exist in the desktop summary/panel but were absent on mobile, which
 * meant a phone cashier could not discount or hold a sale at all.
 *
 * The strip is `flex-1 min-w-0`: it takes the room the total and the primary
 * button leave behind and scrolls internally. It used to be `w-full`, which
 * made it claim the whole bar and pushed the total and the Pay button off the
 * right edge, so they overlapped each other at 360px.
 */
export function MobileCartActions({ discount, onDiscount, onHold, onHeld, heldCount = 0, onClear }: MobileCartActionsProps) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
      <button
        type="button"
        onClick={onDiscount}
        className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
      >
        <Percent className="size-3.5" />
        {discount > 0 ? formatCurrency(discount) : 'Discount'}
      </button>

      {onHold && (
        <button
          type="button"
          onClick={onHold}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
        >
          <Pause className="size-3.5" /> Hold
        </button>
      )}

      {onHeld && heldCount > 0 && (
        <button
          type="button"
          onClick={onHeld}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
        >
          <History className="size-3.5" /> Held ({heldCount})
        </button>
      )}

      <button
        type="button"
        onClick={onClear}
        aria-label="Clear cart"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  )
}
