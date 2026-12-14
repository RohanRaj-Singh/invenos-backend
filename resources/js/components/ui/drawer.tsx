import * as React from "react"
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"

import { cn } from "@/lib/utils"

function Drawer({ ...props }: DrawerPrimitive.Root.Props) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />
}

function DrawerClose({ ...props }: DrawerPrimitive.Close.Props) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerPortal({ ...props }: DrawerPrimitive.Portal.Props) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}

function DrawerVirtualKeyboardProvider({ ...props }: DrawerPrimitive.VirtualKeyboardProvider.Props) {
  return <DrawerPrimitive.VirtualKeyboardProvider {...props} />
}

function DrawerBackdrop({ className, ...props }: DrawerPrimitive.Backdrop.Props) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-backdrop"
      className={cn(
        "fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 supports-backdrop-filter:backdrop-blur-xs data-ending-style:opacity-0 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  )
}

function DrawerViewport({ className, ...props }: DrawerPrimitive.Viewport.Props) {
  return (
    <DrawerPrimitive.Viewport
      data-slot="drawer-viewport"
      className={cn(
        // Anchors the popup to the bottom edge. The viewport itself must not
        // swallow presses meant for the backdrop.
        "pointer-events-none fixed inset-0 z-50 flex items-end justify-center",
        // Base UI publishes the software-keyboard inset on the viewport when
        // the drawer is wrapped in Drawer.VirtualKeyboardProvider. It is 0px
        // otherwise, so this is inert outside keyboard-aware surfaces.
        "pb-[var(--drawer-keyboard-inset,0px)]",
        className
      )}
      {...props}
    />
  )
}

function DrawerPopup({ className, ...props }: DrawerPrimitive.Popup.Props) {
  return (
    <DrawerPrimitive.Popup
      data-slot="drawer-popup"
      className={cn(
        "pointer-events-auto relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-border bg-popover text-sm text-popover-foreground shadow-lg outline-none",
        "transition-transform duration-200 ease-out data-[swiping]:transition-none",
        // Base UI drives these variables during a swipe. Applying them here is
        // what makes the drag follow the finger; no gesture logic is local.
        "[transform:translateY(calc(var(--drawer-snap-point-offset,0px)_+_var(--drawer-swipe-movement-y,0px)))]",
        "data-[starting-style]:[transform:translateY(100%)] data-[ending-style]:[transform:translateY(100%)]",
        className
      )}
      {...props}
    />
  )
}

/**
 * Side-opening presentation of the same Drawer primitive.
 *
 * The bottom popup is anchored with `rounded-t` and translateY animations; a
 * navigation rail needs the opposite edge treatment. This is a presentation
 * variant, not a second overlay system: Root, Portal, Backdrop and Viewport are
 * shared with the bottom drawer.
 */
function DrawerSidePopup({
  className,
  side = 'left',
  ...props
}: DrawerPrimitive.Popup.Props & {
  side?: 'left' | 'right'
}) {
  const fromLeft = side === 'left'

  return (
    <DrawerPrimitive.Popup
      data-slot="drawer-side-popup"
      data-side={side}
      className={cn(
        'pointer-events-auto fixed inset-y-0 z-50 flex h-full w-[min(20rem,85vw)] flex-col overflow-hidden bg-popover text-sm text-popover-foreground shadow-lg outline-none',
        fromLeft ? 'left-0 border-r border-border' : 'right-0 border-l border-border',
        'transition-transform duration-200 ease-out data-[swiping]:transition-none',
        '[transform:translateX(var(--drawer-swipe-movement-x,0px))]',
        fromLeft
          ? 'data-[starting-style]:[transform:translateX(-100%)] data-[ending-style]:[transform:translateX(-100%)]'
          : 'data-[starting-style]:[transform:translateX(100%)] data-[ending-style]:[transform:translateX(100%)]',
        className
      )}
      {...props}
    />
  )
}

function DrawerContent({ className, ...props }: DrawerPrimitive.Content.Props) {
  return (
    <DrawerPrimitive.Content
      data-slot="drawer-content"
      className={cn("flex min-h-0 flex-1 flex-col", className)}
      {...props}
    />
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  )
}

function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn("font-heading text-base font-medium text-foreground", className)}
      {...props}
    />
  )
}

function DrawerDescription({ className, ...props }: DrawerPrimitive.Description.Props) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerClose,
  DrawerPortal,
  DrawerVirtualKeyboardProvider,
  DrawerBackdrop,
  DrawerViewport,
  DrawerPopup,
  DrawerSidePopup,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
}
