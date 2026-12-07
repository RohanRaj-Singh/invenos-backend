import { Link } from '@inertiajs/react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MobileListItemProps {
  title: string
  subtitle?: string
  leading?: React.ReactNode
  trailing?: React.ReactNode
  /** Small status line shown under the subtitle (e.g. a badge). */
  badge?: React.ReactNode
  href?: string
  onClick?: () => void
  className?: string
  /** Adds a trailing chevron to signal the row navigates. */
  showChevron?: boolean
  /**
   * ARIA role for the interactive element. A row inside a listbox must be an
   * `option`, otherwise the list semantics are lost.
   */
  role?: string
  'aria-selected'?: boolean
}

const rowClass =
  'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/**
 * One tappable row. Rendered as a link when `href` is given, otherwise a button,
 * so the interactive element is always semantically correct and at least 44px
 * tall. Long titles truncate rather than forcing horizontal scroll.
 */
export function MobileListItem({
  title,
  subtitle,
  leading,
  trailing,
  badge,
  href,
  onClick,
  className,
  showChevron = false,
  role,
  'aria-selected': ariaSelected,
}: MobileListItemProps) {
  const content = (
    <>
      {leading && <span className="shrink-0">{leading}</span>}

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{title}</span>
        {subtitle && (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{subtitle}</span>
        )}
        {badge && <span className="mt-1 block">{badge}</span>}
      </span>

      {trailing && <span className="shrink-0">{trailing}</span>}

      {showChevron && <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" aria-hidden="true" />}
    </>
  )

  const classes = cn(rowClass, 'min-h-11', className)

  if (href) {
    return (
      <Link href={href} className={classes} role={role} aria-selected={ariaSelected}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={classes}
      role={role}
      aria-selected={ariaSelected}
    >
      {content}
    </button>
  )
}
