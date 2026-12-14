import { useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { MobileBottomSheet } from './MobileBottomSheet'
import { useDeviceProfile } from './useDeviceProfile'
import { canRunConfirm, resolveConfirmPresentation, runConfirmAction } from './confirm-sheet-core'

export interface ConfirmSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  /** Defaults to "Confirm". Prefer a specific verb from the caller. */
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'default' | 'destructive'
  /** The caller owns the operation; this component only runs and reports it. */
  onConfirm: () => void | Promise<void>
  /** Called only for the explicit Cancel button. */
  onCancel?: () => void
  /** Receives a rejected onConfirm promise. Without it the rejection surfaces. */
  onError?: (error: unknown) => void
  /** External busy state owned by the caller. */
  loading?: boolean
  disabled?: boolean
  className?: string
}

/**
 * Reusable confirmation surface.
 *
 * Phone: Base UI Drawer through MobileBottomSheet.
 * Tablet/desktop: the existing centred Dialog.
 *
 * It performs no requests and contains no business rules. If `onConfirm`
 * returns a promise the surface stays open until it settles, blocks duplicate
 * submissions and cannot be dismissed while pending.
 */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  onConfirm,
  onCancel,
  onError,
  loading = false,
  disabled = false,
  className,
}: ConfirmSheetProps) {
  const device = useDeviceProfile()
  const [pending, setPending] = useState(false)
  // Closes the same-tick gap before React re-renders the disabled button.
  const inFlight = useRef(false)

  const busy = pending || loading
  const confirmBlocked = !canRunConfirm({ pending, loading, disabled })
  // Dismissal is blocked while an operation is running, but `disabled` only
  // affects the confirm action: the user can always back out of a disabled one.
  const dismissBlocked = pending || loading
  const presentation = resolveConfirmPresentation(device)

  const handleOpenChange = (next: boolean) => {
    // A running operation must not be dismissed accidentally.
    if (!next && dismissBlocked) return
    onOpenChange(next)
  }

  const handleCancel = () => {
    if (dismissBlocked) return
    onCancel?.()
    onOpenChange(false)
  }

  const handleConfirm = async () => {
    if (inFlight.current || confirmBlocked) return
    inFlight.current = true
    try {
      await runConfirmAction(onConfirm, {
        onPending: setPending,
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          if (onError) onError(error)
          else throw error
        },
      })
    } finally {
      inFlight.current = false
    }
  }

  const actions = (
    <div
      aria-busy={busy || undefined}
      className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end"
    >
      <Button variant="outline" size="touch" onClick={handleCancel} disabled={dismissBlocked}>
        {cancelLabel}
      </Button>
      <Button
        variant={variant === 'destructive' ? 'destructive' : 'default'}
        size="touch"
        onClick={handleConfirm}
        disabled={confirmBlocked}
        className="gap-2"
      >
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {busy ? `${confirmLabel}...` : confirmLabel}
      </Button>
    </div>
  )

  if (presentation === 'sheet') {
    return (
      <MobileBottomSheet
        open={open}
        onOpenChange={handleOpenChange}
        title={title}
        description={description}
        showCloseButton={false}
        className={className}
        bodyClassName="space-y-4"
      >
        {actions}
      </MobileBottomSheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={cn('sm:max-w-md', className)} showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {actions}
      </DialogContent>
    </Dialog>
  )
}
