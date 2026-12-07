import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface MobileBottomSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  /** Classes for the scrollable body, not the sheet itself. */
  bodyClassName?: string
  className?: string
  showCloseButton?: boolean
}

/**
 * Bottom sheet for mobile contextual surfaces.
 *
 * A thin presentation wrapper over the existing Sheet primitive (which is
 * already built on Base UI and animated) — deliberately not a second overlay
 * system, and not a Vaul replacement. The sheet is capped to the visible
 * viewport so content scrolls inside the sheet while the page behind it stays
 * put.
 */
export function MobileBottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  bodyClassName,
  className,
  showCloseButton = true,
}: MobileBottomSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={showCloseButton}
        className={cn(
          // Stays inside the visible viewport; dvh follows mobile browser chrome.
          'max-h-[85vh] max-h-[85dvh] gap-0 rounded-t-2xl p-0',
          className
        )}
      >
        {/* Grab handle: purely visual affordance that this surface is dismissible. */}
        <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <div className="h-1 w-10 rounded-full bg-muted-foreground/25" />
        </div>

        <SheetHeader className="px-4 pb-2 pt-1 text-left">
          <SheetTitle className="text-base">{title}</SheetTitle>
          {description && (
            <SheetDescription className="text-xs">{description}</SheetDescription>
          )}
        </SheetHeader>

        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4',
            // Safe-area padding lives on the scroll body so the last control is
            // never under the home indicator.
            'pb-[calc(1rem+var(--safe-bottom))]',
            bodyClassName
          )}
        >
          {children}
        </div>
      </SheetContent>
    </Sheet>
  )
}
