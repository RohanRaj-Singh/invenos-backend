import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface MobileLoadingStateProps {
  /** Row skeletons instead of a spinner, for list placeholders. */
  variant?: 'spinner' | 'rows'
  rows?: number
  label?: string
  compact?: boolean
  className?: string
}

/**
 * Loading placeholder sized so it matches the content it replaces; using the
 * same row height avoids the layout shift a centred spinner causes.
 *
 * This is for a surface that has nothing useful to show yet. For a background
 * refresh, keep the existing content mounted and render a `compact` spinner
 * beside it instead of replacing the list.
 *
 * `role="status"` already implies a polite live region, so no extra
 * `aria-live` is added. Animations are disabled under reduced motion.
 */
export function MobileLoadingState({
  variant = 'rows',
  rows = 4,
  label = 'Loading',
  compact = false,
  className,
}: MobileLoadingStateProps) {
  if (variant === 'spinner') {
    return (
      <div
        className={cn(
          'flex items-center justify-center gap-2 text-muted-foreground',
          compact ? 'py-6' : 'py-12',
          className,
        )}
        role="status"
      >
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        <span className="text-xs">{label}</span>
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', className)} role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className={cn(
            'animate-pulse rounded-lg border border-border bg-muted/40 motion-reduce:animate-none',
            compact ? 'h-10' : 'h-14',
          )}
          aria-hidden="true"
        />
      ))}
    </div>
  )
}
