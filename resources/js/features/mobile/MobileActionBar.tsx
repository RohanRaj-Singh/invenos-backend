import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export interface MobileActionBarProps {
  /** Custom action content. Existing consumers use this instead of the slots. */
  children?: React.ReactNode
  className?: string
  /**
   * Set on pages that hide BottomNav (e.g. POS). The bar then owns the bottom
   * edge and the home-indicator inset. Otherwise BottomNav owns both and the
   * bar stacks directly above it.
   */
  standalone?: boolean
  /** Hide the bar and its spacer without discarding page state. */
  hidden?: boolean
  /** Content before the actions, such as a running total. */
  leading?: React.ReactNode
  /** Rendered before the primary action. */
  secondaryAction?: React.ReactNode
  /** The main action. */
  primaryAction?: React.ReactNode
  /** Stack actions full-width instead of keeping one row. */
  stacked?: boolean
  /**
   * Presentation-only busy state: sets aria-busy and dims the bar. Each action
   * still owns its own disabled state and submit logic.
   */
  busy?: boolean
}

const FALLBACK_HEIGHT_STANDALONE = 'calc(3.3125rem + var(--safe-bottom))'
const FALLBACK_HEIGHT = '3.25rem'

/**
 * Fixed bottom action bar for mobile workflows.
 *
 * Ownership:
 * - AppLayout owns the shell, the main scroll container and the global
 *   `--kb-inset` variable.
 * - BottomNav owns the bottom edge and the safe-area inset when it is visible.
 * - This bar owns its own fixed position and the flow spacer below.
 * - Pages own content padding only; they must not add nav or safe-area
 *   clearance for this bar.
 *
 * Positioning:
 * - standalone (nav hidden): `bottom: 0` plus the safe-area inset in padding.
 *   The keyboard is applied once as `margin-bottom: var(--kb-inset)`.
 * - nav visible: `bottom: max(4rem + safe-bottom, var(--kb-inset))`. This is
 *   the single expression for "above the nav, or above the keyboard if it is
 *   taller". No margin is added in this case.
 *
 * The bar is sm:hidden, matching the mobile branch of the pages it serves.
 */
export function MobileActionBar({
  children,
  className,
  standalone = false,
  hidden = false,
  leading,
  secondaryAction,
  primaryAction,
  stacked = false,
  busy = false,
}: MobileActionBarProps) {
  const barRef = useRef<HTMLDivElement>(null)
  const [barHeight, setBarHeight] = useState<number | null>(null)

  // Measure the real bar instead of guessing: the tallest control sets the
  // height, and it changes with loading/stacked content. ResizeObserver keeps
  // the spacer in sync when the content changes without a window resize.
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return

    const measure = () => setBarHeight(bar.offsetHeight)

    measure()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    observer?.observe(bar)
    window.addEventListener('resize', measure)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  const fallbackHeight = standalone ? FALLBACK_HEIGHT_STANDALONE : FALLBACK_HEIGHT

  return (
    <>
      <div
        ref={barRef}
        data-slot="mobile-action-bar"
        role="group"
        aria-label="Page actions"
        aria-busy={busy || undefined}
        className={cn(
          'fixed inset-x-0 z-30 border-t border-border bg-background/95 backdrop-blur sm:hidden',
          standalone
            ? 'bottom-0'
            : 'bottom-[max(calc(4rem+var(--safe-bottom)),var(--kb-inset))]',
          'px-4 pt-3',
          busy && 'opacity-60',
          hidden && 'hidden',
          className
        )}
        style={
          standalone
            ? {
                paddingBottom: 'calc(0.75rem + var(--safe-bottom))',
                marginBottom: 'var(--kb-inset)',
              }
            : { paddingBottom: '0.75rem' }
        }
      >
        <div className={cn('flex gap-2', stacked ? 'flex-col items-stretch' : 'items-center')}>
          {leading && <div className={cn('shrink-0', stacked && 'w-full')}>{leading}</div>}
          {children}
          {secondaryAction}
          {primaryAction}
        </div>
      </div>

      {/* The single clearance owner for this bar. Pages must not duplicate it. */}
      <div
        data-slot="mobile-action-bar-spacer"
        className="sm:hidden"
        aria-hidden="true"
        style={{ height: hidden ? 0 : (barHeight ?? fallbackHeight) }}
      />
    </>
  )
}
