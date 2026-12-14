import type { NavigationItem } from './registry'

/**
 * Pure mobile navigation helpers.
 *
 * No registry is imported at runtime here, so this module can be unit-tested
 * by Node without a bundler. `mobile-navigation.ts` supplies the
 * permission-filtered registry data.
 */

/** Content slots in the bottom bar; More is always the last destination. */
const PRIMARY_SLOTS = 3

/**
 * Ordered candidates for the bottom bar. The first permitted three fill it, so
 * losing a destination promotes the next useful one instead of leaving a dead
 * slot.
 *
 * The Sales list represents the Sales module: POS is its focused child and
 * hides the bar while open, so a POS tab would rarely be the active one. POS
 * stays one tap away from Sales and the header quick action.
 */
const PRIMARY_CANDIDATES: readonly { key: string; overrides?: Partial<NavigationItem> }[] = [
  { key: 'home' },
  { key: 'sales-list', overrides: { label: 'Sales' } },
  { key: 'inventory' },
  { key: 'purchases' },
]

/** The permitted destinations for the bottom bar, at most three. */
export function selectPrimaryNavigation(availableItems: NavigationItem[]): NavigationItem[] {
  const available = new Map(availableItems.map((item) => [item.key, item]))
  const items: NavigationItem[] = []

  for (const candidate of PRIMARY_CANDIDATES) {
    const item = available.get(candidate.key)
    if (!item) continue

    items.push(candidate.overrides ? { ...item, ...candidate.overrides } : item)
    if (items.length === PRIMARY_SLOTS) break
  }

  return items
}

/** Segment-safe active check. Broad substring matching is deliberately avoided. */
export function isNavigationItemActive(item: NavigationItem, url: string): boolean {
  const href = item.href
  if (!href || href === '#') return false

  const path = url.split(/[?#]/)[0]
  if (href === '/') return path === '/'
  return path === href || path.startsWith(`${href}/`)
}

/**
 * The most specific active destination. `/sales/pos` activates POS, not the
 * Sales list that also matches `/sales`.
 */
export function activeNavigationKey(items: NavigationItem[], url: string): string | null {
  const matches = items.filter((item) => isNavigationItemActive(item, url))
  if (matches.length === 0) return null

  return matches.reduce((best, item) =>
    (item.href?.length ?? 0) > (best.href?.length ?? 0) ? item : best,
  ).key
}
