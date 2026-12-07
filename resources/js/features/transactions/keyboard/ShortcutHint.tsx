import { cn } from '@/lib/utils'

interface ShortcutHintProps {
  /** The key combination, e.g. "F2" or "Ctrl ⏎". */
  keys: string
  className?: string
}

/**
 * A small key cap shown beside an action.
 *
 * Discoverability: a shortcut nobody can see is a shortcut nobody uses. The
 * hint sits on the action it belongs to, so it is only shown where it applies.
 */
export function ShortcutHint({ keys, className }: ShortcutHintProps) {
  return (
    <kbd
      className={cn(
        'pointer-events-none hidden items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex',
        className,
      )}
    >
      {keys}
    </kbd>
  )
}
