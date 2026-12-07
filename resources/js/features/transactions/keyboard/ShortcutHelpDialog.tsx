import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

export interface ShortcutEntry {
  keys: string
  action: string
}

/**
 * The shortcuts that every transaction screen shares.
 *
 * These are the only ones listed by default, so the reference never advertises
 * a key that does nothing. A screen that supports more (a party picker, a
 * quantity stepper) passes its own extra entries.
 */
export const TRANSACTION_SHORTCUTS: ShortcutEntry[] = [
  { keys: 'F2', action: 'Focus product search' },
  { keys: 'Enter', action: 'Add the highlighted search result' },
  { keys: '↑ ↓', action: 'Move through search results' },
  { keys: 'F9', action: 'Open payment' },
  { keys: 'Ctrl + Enter', action: 'Open the confirmation step' },
  { keys: 'Esc', action: 'Close a dialog or cancel an edit' },
]

/** The shortcuts that only apply to a screen with a party picker. */
export const PARTY_SHORTCUT: ShortcutEntry = {
  keys: 'F3',
  action: 'Open the customer / supplier picker',
}

/** The shortcuts that only apply to a screen with a quantity stepper. */
export const QUANTITY_SHORTCUT: ShortcutEntry = {
  keys: 'F4',
  action: 'Edit the quantity of a line',
}

interface ShortcutHelpDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Extra entries for this screen, appended after the shared ones. */
  extra?: ShortcutEntry[]
  /** Noun used in the description, e.g. "sale" or "purchase". */
  documentLabel?: string
}

/**
 * Compact shortcut reference.
 *
 * The shortcuts existed but nothing on screen revealed them, so a first-time
 * cashier had no way to learn them without reading the source.
 */
export default function ShortcutHelpDialog({
  open,
  onOpenChange,
  extra = [],
  documentLabel = 'sale',
}: ShortcutHelpDialogProps) {
  const entries = [...TRANSACTION_SHORTCUTS, ...extra]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm gap-0 p-0">
        <DialogHeader className="p-5 pb-3">
          <DialogTitle className="text-base">Keyboard shortcuts</DialogTitle>
          <DialogDescription className="text-xs">
            Available while recording a {documentLabel}.
          </DialogDescription>
        </DialogHeader>
        <div className="px-5 pb-5">
          <dl className="space-y-1.5">
            {entries.map((entry) => (
              <div key={entry.keys} className="flex items-center justify-between gap-4">
                <dt className="text-xs text-muted-foreground">{entry.action}</dt>
                <dd>
                  <kbd className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                    {entry.keys}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  )
}
