import { cn } from '@/lib/utils'

export interface MobileEmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  /** The caller owns the action element (Button, Link, etc.). */
  action?: React.ReactNode
  className?: string
  /** Tighter spacing for drawers, sheets and inline sections. */
  compact?: boolean
}

/**
 * Shared empty-state presentation.
 *
 * It is deliberately generic: the consumer supplies the meaning ("no records",
 * "no matches", "no options"). Icons are decorative and hidden from assistive
 * technology; the title and description carry the message.
 */
export function MobileEmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: MobileEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex w-full flex-col items-center justify-center px-2 text-center',
        compact ? 'py-6' : 'py-12',
        className,
      )}
    >
      {icon && (
        <div
          aria-hidden="true"
          className="mb-3 flex items-center justify-center text-muted-foreground/50 [&_svg]:size-9"
        >
          {icon}
        </div>
      )}

      <p className="text-sm font-medium text-foreground">{title}</p>

      {description && (
        <p className="mt-1 max-w-xs text-xs text-muted-foreground">{description}</p>
      )}

      {action && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  )
}
