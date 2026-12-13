import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface MobileStickyActionsProps {
  children: React.ReactNode
  className?: string
  /**
   * Set on pages that hide BottomNav (e.g. POS): the bar then sits on the
   * viewport edge and pays the home-indicator inset itself. When BottomNav is
   * visible the bar stacks on top of it instead, and the nav owns the inset.
   */
  standalone?: boolean
  /**
   * Hide the bar entirely. The payment drawer covers the bottom of the screen
   * with its own Confirm button, so leaving this visible put two different
   * primary actions in the same place.
   */
  hidden?: boolean
}

/**
 * Fixed bottom action bar for mobile forms and workflows.
 *
 * Sits above the on-screen keyboard using the --kb-inset variable published by
 * AppLayout (M1), and above the home indicator using --safe-bottom.
 *
 * The bar itself is sm:hidden. It is a `fixed inset-x-0 bottom-0` surface, so
 * without the breakpoint it rendered on desktop too and covered the real
 * payment panel underneath it — the two layouts appeared together.
 */
export function MobileStickyActions({ children, className, standalone = false, hidden = false }: MobileStickyActionsProps) {
  // One expression for both the bar's padding and the reserved flow height, so
  // the spacer can never drift from the real bar (a fixed 60px previously
  // under-reserved by the border and button rounding and overlapped content).
  const paddingY = standalone
    ? 'calc(0.75rem + var(--safe-bottom))'
    : '0.75rem'

  const barRef = useRef<HTMLDivElement>(null)
  const [spacerHeight, setSpacerHeight] = useState<number | null>(null)

  // Measure the real bar instead of guessing its height: the tallest control
  // inside it sets the height, so it differs per page.
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return

    const measure = () => setSpacerHeight(bar.offsetHeight)

    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const fallbackHeight = standalone
    ? 'calc(3.3125rem + var(--safe-bottom))'
    : '3.25rem'

  return (
    <>
      <div
        ref={barRef}
        className={cn(
          // sm:hidden is load-bearing: this is a fixed overlay, and both callers
          // render a desktop action bar at the same breakpoint.
          'fixed inset-x-0 z-30 border-t border-border bg-background/95 backdrop-blur sm:hidden',
          // With BottomNav visible the bar stacks directly on top of it. The
          // max() lets --kb-inset (added as margin below) slide the bar down
          // onto the keyboard instead of leaving the nav's height as a gap.
          standalone
            ? 'bottom-0'
            : 'bottom-[max(0px,calc(4rem_+_var(--safe-bottom)_-_var(--kb-inset)))]',
          'px-4 pt-3',
          hidden && 'hidden',
          className
        )}
        style={{
          // Lift the bar above the keyboard, and keep its content clear of the
          // home indicator. Both variables are 0 on desktop.
          paddingBottom: paddingY,
          marginBottom: 'var(--kb-inset)',
        }}
      >
        {/* The row never wraps: the actions strip scrolls internally rather
            than pushing the primary button onto a second line. `min-w-0` on the
            strip is what lets it shrink, so the total and the primary button
            keep their width instead of being pushed off the right edge. */}
        <div className="flex items-center gap-2">
          {children}
        </div>
      </div>

      {/* Reserves the measured bar height in the flow. */}
      <div
        className="sm:hidden"
        aria-hidden="true"
        style={{ height: hidden ? 0 : (spacerHeight ?? fallbackHeight) }}
      />
    </>
  )
}
