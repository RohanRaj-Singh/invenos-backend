import { companyNavigation, visibleNavigation, type NavigationAuth, type NavigationItem } from './registry'
import { selectPrimaryNavigation } from './mobile-navigation-core'

/**
 * Registry-derived mobile shortcuts.
 *
 * The bottom bar and the full sidebar Drawer are presentations of the same
 * permission-aware definitions as the desktop sidebar.
 */

export { activeNavigationKey, isNavigationItemActive } from './mobile-navigation-core'

function flattenNavigation(items: NavigationItem[]): NavigationItem[] {
  return items.flatMap((item) => [
    item,
    ...(item.children ? flattenNavigation(item.children) : []),
  ])
}

/** The permitted destinations for the bottom bar, at most three. */
export function primaryMobileNavigation(auth: NavigationAuth): NavigationItem[] {
  return selectPrimaryNavigation(flattenNavigation(visibleNavigation(companyNavigation, auth)))
}
