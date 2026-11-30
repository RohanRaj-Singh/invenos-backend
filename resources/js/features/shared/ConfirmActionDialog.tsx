import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface ConfirmActionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  processing?: boolean
  onConfirm: () => void
  children?: React.ReactNode
}

/**
 * Generic destructive confirmation. Used by the transaction lists so every
 * delete goes through the same prompt instead of a native confirm().
 */
export function ConfirmActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Delete',
  processing = false,
  onConfirm,
  children,
}: ConfirmActionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm gap-0 p-0">
        <DialogHeader className="p-5 pb-0">
          <DialogTitle className="text-base">{title}</DialogTitle>
        </DialogHeader>
        <div className="p-5 space-y-4">
          <p className="text-sm text-muted-foreground">{description}</p>
          {children}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 h-10"
              onClick={() => onOpenChange(false)}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1 h-10 gap-1.5"
              onClick={onConfirm}
              disabled={processing}
            >
              {processing ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              {confirmLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
