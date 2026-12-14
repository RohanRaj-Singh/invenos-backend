import { getFocusedWorkflow } from '@/features/mobile/focused-workflows'
import type { DeviceProfile } from '@/features/mobile/useDeviceProfile'
import { resolveNavigationMode, type NavigationMode } from './navigation-mode-core'

export { TABLET_SIDEBAR_MIN_SHORT_SIDE } from './navigation-mode-core'
export type { NavigationMode } from './navigation-mode-core'

/**
 * Combine device category with focused-workflow identity.
 *
 * - Phone (portrait or landscape): bottom navigation, unless the workflow
 *   explicitly hides it.
 * - Tablet: bottom navigation below a 1024px shortest side, sidebar at or
 *   above it, in either orientation. No third navigation system.
 * - Desktop: sidebar, including narrow desktop windows with a fine pointer.
 *
 * Tablet falls back to the workflow's desktop presentation because no
 * tablet-specific presentation has been approved.
 */
export function navigationMode(device: DeviceProfile, pageComponent: string): NavigationMode {
  return resolveNavigationMode(device, getFocusedWorkflow(pageComponent))
}
