import { ConfirmSheet } from '@/features/mobile'

interface ClearConfirmDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  itemCount: number
  onConfirm: () => void
}

/**
 * Clear-cart confirmation shared by POS and Purchase Bill.
 *
 * The public API is unchanged; the surface is now ConfirmSheet, so phones get
 * the bottom sheet and desktop keeps the centred dialog.
 */
export function ConfirmClearDialog({
  open,
  onOpenChange,
  itemCount,
  onConfirm,
}: ClearConfirmDialogProps) {
  return (
    <ConfirmSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Clear Cart?"
      description={`Remove all ${itemCount} item${itemCount === 1 ? '' : 's'}? This cannot be undone.`}
      confirmLabel="Clear All"
      variant="destructive"
      onConfirm={onConfirm}
    />
  )
}
