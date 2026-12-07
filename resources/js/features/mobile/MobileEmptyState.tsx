import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface MobileEmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  secondaryLabel?: string
  onSecondary?: () => void
  className?: string
  compact?: boolean
}

/** Shared empty state so lists and pickers don't each invent their own. */
export function MobileEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  className,
  compact = false,
}: MobileEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'py-6' : 'py-12',
        className
      )}
    >
      {icon && (
        <div className="mb-3 flex items-center justify-center text-muted-foreground/50 [&_svg]:size-9">
          {icon}
        </div>
      )}

      <p className="text-sm font-medium text-foreground">{title}</p>

      {description && (
        <p className="mt-1 max-w-[28ch] text-xs text-muted-foreground">{description}</p>
      )}

      {(actionLabel || secondaryLabel) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {actionLabel && onAction && (
            <Button size="touch" onClick={onAction}>{actionLabel}</Button>
          )}
          {secondaryLabel && onSecondary && (
            <Button size="touch" variant="outline" onClick={onSecondary}>{secondaryLabel}</Button>
          )}
        </div>
      )}
    </div>
  )
}
