import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerDescription,
  DrawerPortal,
  DrawerSidePopup,
  DrawerTitle,
  DrawerViewport,
} from '@/components/ui/drawer'
import { SidebarNavigation } from './SidebarNavigation'

interface SidebarDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Mobile/tablet presentation of the full sidebar.
 *
 * Same navigation content as the desktop rail, in a left side Drawer from the
 * shared Base UI foundation. The hamburger and the More destination both open
 * this one surface.
 */
export function SidebarDrawer({ open, onOpenChange }: SidebarDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="left">
      <DrawerPortal>
        <DrawerBackdrop />
        <DrawerViewport className="items-stretch justify-start">
          <DrawerSidePopup side="left">
            <DrawerTitle className="sr-only">Navigation</DrawerTitle>
            <DrawerDescription className="sr-only">
              All application modules
            </DrawerDescription>
            <DrawerContent className="flex h-full min-h-0 flex-col pb-safe pt-safe">
              <SidebarNavigation
                onNavigate={() => onOpenChange(false)}
                onClose={() => onOpenChange(false)}
              />
            </DrawerContent>
          </DrawerSidePopup>
        </DrawerViewport>
      </DrawerPortal>
    </Drawer>
  )
}
