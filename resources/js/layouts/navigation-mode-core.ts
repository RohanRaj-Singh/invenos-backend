import type { DeviceProfile } from '@/features/mobile/useDeviceProfile'
import type { FocusedWorkflow } from '@/features/mobile/focused-workflows'

/**
 * A tablet needs the desktop sidebar only when its shortest side reaches this
 * width. Using the shortest side makes the decision orientation-independent:
 * rotating a 768x1024 tablet must not swap its navigation model.
 */
export const TABLET_SIDEBAR_MIN_SHORT_SIDE = 1024

export interface NavigationMode {
  /** Bottom navigation is rendered and the main column reserves its space. */
  bottomNav: boolean
  /** Desktop sidebar is rendered. */
  sidebar: boolean
  /**
   * Reserve the home-indicator inset when a phone hides BottomNav and no
   * workflow-owned bottom surface pays it.
   */
  safeArea: boolean
}

type DeviceShape = Pick<DeviceProfile, 'isPhone' | 'isTablet' | 'isDesktop' | 'width' | 'height'>
type WorkflowShape = Pick<FocusedWorkflow, 'hideBottomNav' | 'ownsBottomInset'> | null

/**
 * Pure shell decision. `ownsBottomInset` only ever affects safeArea; it never
 * decides whether navigation is visible.
 */
export function resolveNavigationMode(
  device: DeviceShape,
  workflow: WorkflowShape,
): NavigationMode {
  const tabletUsesSidebar =
    device.isTablet &&
    Math.min(device.width, device.height) >= TABLET_SIDEBAR_MIN_SHORT_SIDE
  const focusedOnThisDevice = device.isPhone && workflow?.hideBottomNav === true
  const bottomNav =
    !focusedOnThisDevice &&
    (device.isPhone || (device.isTablet && !tabletUsesSidebar))

  return {
    bottomNav,
    sidebar: device.isDesktop || tabletUsesSidebar,
    // Only phones need this. A workflow that owns a fixed bottom surface
    // (POS) already pays the inset; in-flow focused pages (Returns, Transfer)
    // would otherwise end under the home indicator.
    safeArea: device.isPhone && !bottomNav && workflow?.ownsBottomInset !== true,
  }
}
