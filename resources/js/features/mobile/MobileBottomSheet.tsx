import { X } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerPopup,
  DrawerPortal,
  DrawerTitle,
  DrawerViewport,
  DrawerVirtualKeyboardProvider,
} from '@/components/ui/drawer'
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
 * A thin Invenos composition over the Base UI Drawer primitive. Drawer owns
 * the gesture, focus, scroll-lock and keyboard mechanics; this component owns
 * the Invenos chrome (grab handle, header, scroll body, safe-area padding).
 *
 * The public API is unchanged so existing consumers keep working.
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
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerPortal>
        <DrawerBackdrop />
        <DrawerViewport>
          <DrawerVirtualKeyboardProvider>
            <DrawerPopup className={cn('gap-0 p-0', className)}>
              {/* Handle and header deliberately sit outside Drawer.Content:
                  Base UI ignores swipes that start inside Content so that
                  scrolling and text selection win there. Keeping the chrome
                  outside gives the sheet a reliable drag-to-dismiss zone. */}
              <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
                <div className="h-1 w-10 rounded-full bg-muted-foreground/25" />
              </div>

              <DrawerHeader className="px-4 pb-2 pt-1 text-left">
                <DrawerTitle className="text-base">{title}</DrawerTitle>
                {description && (
                  <DrawerDescription className="text-xs">{description}</DrawerDescription>
                )}
              </DrawerHeader>

              <DrawerContent
                className={cn(
                  'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4',
                  // Safe-area padding lives on the scroll body so the last
                  // control is never under the home indicator. The Drawer
                  // viewport owns the keyboard inset; this body owns safe area.
                  'pb-[calc(1rem+var(--safe-bottom))]',
                  bodyClassName
                )}
              >
                {children}
              </DrawerContent>

              {showCloseButton && (
                // A native button styled by the shared variants: Drawer.Close
                // forwards a ref, which a plain function component cannot take.
                <DrawerClose
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
                    'absolute top-3 right-3',
                  )}
                >
                  <X />
                  <span className="sr-only">Close</span>
                </DrawerClose>
              )}
            </DrawerPopup>
          </DrawerVirtualKeyboardProvider>
        </DrawerViewport>
      </DrawerPortal>
    </Drawer>
  )
}
