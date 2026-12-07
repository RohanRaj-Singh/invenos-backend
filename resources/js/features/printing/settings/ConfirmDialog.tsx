import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

/**
 * A small confirmation dialog for destructive actions. Replaces `window.confirm`
 * so the prompt is styled, keyboard-trapped and reachable on touch, and so the
 * destructive button can carry a clear verb.
 */
export default function ConfirmDialog({
  open, title, description, confirmLabel, onConfirm, onCancel,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onCancel() }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription className="text-xs">{description}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" className="min-h-11 sm:min-h-0" onClick={onCancel}>Cancel</Button>
          <Button variant="destructive" className="min-h-11 sm:min-h-0" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
