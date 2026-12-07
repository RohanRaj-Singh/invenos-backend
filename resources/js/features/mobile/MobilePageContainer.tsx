import { cn } from '@/lib/utils'

interface MobilePageContainerProps {
  children: React.ReactNode
  className?: string
  /** Add bottom room for a MobileStickyActions bar rendered by the page. */
  withStickyActions?: boolean
}

/**
 * Consistent page padding for mobile screens.
 *
 * Does not introduce a scroll container: scrolling stays with the app shell's
 * <main> (M1), so pages cannot end up with nested scrollers.
 */
export function MobilePageContainer({ children, className, withStickyActions = false }: MobilePageContainerProps) {
  return (
    <div
      className={cn(
        'px-4 py-4 sm:px-6 lg:px-8',
        withStickyActions && 'pb-[calc(3.75rem+var(--kb-inset))]',
        className
      )}
    >
      {children}
    </div>
  )
}
