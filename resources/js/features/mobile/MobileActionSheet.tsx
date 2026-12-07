import { cn } from '@/lib/utils'
import { MobileBottomSheet } from './MobileBottomSheet'

export interface ActionSheetItem {
  label: string
  icon?: React.ReactNode
  onSelect: () => void
  destructive?: boolean
  disabled?: boolean
  /** Optional one-line context shown under the label. */
  description?: string
}

interface MobileActionSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  actions: ActionSheetItem[]
}

/**
 * List of contextual actions in a bottom sheet.
 *
 * Business-specific actions are supplied by the caller — this component never
 * knows what a product, contact or transaction is.
 */
export function MobileActionSheet({
  open,
  onOpenChange,
  title,
  description,
  actions,
}: MobileActionSheetProps) {
  return (
    <MobileBottomSheet open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <ul className="space-y-1.5">
        {actions.map((action) => (
          <li key={action.label}>
            <button
              type="button"
              disabled={action.disabled}
              onClick={() => {
                if (action.disabled) return
                onOpenChange(false)
                action.onSelect()
              }}
              className={cn(
                // 48px tall: comfortably above the 44px minimum.
                'flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                action.destructive
                  ? 'text-destructive hover:bg-destructive/10'
                  : 'text-foreground hover:bg-muted',
                action.disabled && 'pointer-events-none opacity-50'
              )}
            >
              {action.icon && <span className="shrink-0 [&_svg]:size-4">{action.icon}</span>}
              <span className="min-w-0 flex-1">
                <span className="block truncate">{action.label}</span>
                {action.description && (
                  <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                    {action.description}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => onOpenChange(false)}
        className="mt-2 w-full rounded-lg border border-border py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Cancel
      </button>
    </MobileBottomSheet>
  )
}
