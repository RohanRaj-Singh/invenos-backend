import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MobileLoadingStateProps {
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
        className={cn('flex items-center justify-center gap-2 text-muted-foreground', compact ? 'py-6' : 'py-12', className)}
        role="status"
        aria-live="polite"
      >
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        <span className="text-xs">{label}</span>
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', className)} role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className={cn('animate-pulse rounded-lg border border-border bg-muted/40', compact ? 'h-10' : 'h-14')}
          aria-hidden="true"
        />
      ))}
    </div>
  )
}
