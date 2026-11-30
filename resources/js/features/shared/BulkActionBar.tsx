import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface BulkActionBarProps {
  count: number
  onClear: () => void
  children: React.ReactNode
  className?: string
}

/**
 * Sticky toolbar shown only while rows are selected. Actions are supplied by
 * the page so each list controls its own permission gating.
 */
export function BulkActionBar({ count, onClear, children, className }: BulkActionBarProps) {
  if (count === 0) return null

  return (
    <div
      className={cn(
        'sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/95 px-3 py-2 shadow-sm backdrop-blur',
        className
      )}
    >
      <span className="text-xs font-medium text-foreground">
        {count} selected
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {children}
        <Button variant="ghost" size="sm" onClick={onClear} className="gap-1.5 h-8 text-muted-foreground">
          <X className="size-3.5" /> Clear
        </Button>
      </div>
    </div>
  )
}
