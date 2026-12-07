import { useEffect, useState, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MobileBottomSheet } from './MobileBottomSheet'

interface ResponsiveFormSurfaceProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  /** Rendered as a fixed footer inside the surface (mobile) / under the fields (desktop). */
  footer?: ReactNode
  /** Extra classes for the scrollable body. */
  bodyClassName?: string
}

/**
 * The mobile breakpoint, in CSS pixels. Mirrors Tailwind's `sm`.
 */
const MOBILE_BREAKPOINT = 640

/**
 * Read the viewport width once and keep it in sync.
 *
 * The breakpoint is needed in JavaScript (not only in CSS) because the two
 * presentations are different components: a bottom sheet on a phone and a
 * centred dialog on a desktop. Rendering both and hiding one with CSS would
 * duplicate every form and leave two live copies of the same state.
 */
function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.innerWidth < MOBILE_BREAKPOINT
  })

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return isMobile
}

/**
 * One form surface, presented the way the screen size wants it.
 *
 * The runtime customer/supplier/product forms previously rendered as a mobile
 * bottom sheet at every width, because `MobileBottomSheet` is built on a sheet
 * whose `side="bottom"` variant has no `sm:` breakpoint. On a desktop that put
 * a phone-shaped panel at the bottom of the screen while every other overlay
 * on the page was a centred dialog.
 *
 * This component picks the presentation instead:
 * - phone: the existing bottom sheet, scrolling internally, clear of the
 *   on-screen keyboard
 * - desktop: a centred dialog, so the transaction behind it stays visible
 *
 * The form itself is written once and rendered by both.
 */
export function ResponsiveFormSurface({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  bodyClassName,
}: ResponsiveFormSurfaceProps) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        description={description}
        bodyClassName={bodyClassName}
      >
        <div className="space-y-3 pb-2">
          {children}
          {footer}
        </div>
      </MobileBottomSheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md gap-0 p-0">
        <DialogHeader className="p-5 pb-0">
          <DialogTitle className="text-base">{title}</DialogTitle>
          {description && <DialogDescription className="text-xs">{description}</DialogDescription>}
        </DialogHeader>
        <div className="p-5">
          <div className="space-y-3">{children}</div>
          {footer}
        </div>
      </DialogContent>
    </Dialog>
  )
}
