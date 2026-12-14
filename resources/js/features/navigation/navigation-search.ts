import type { NavigationItem } from './registry'

/**
 * Filter a navigation hierarchy by label.
 *
 * - A matching parent keeps its whole subtree (the user searched for the group).
 * - A non-matching parent is kept only when a descendant matches, with its
 *   children pruned to the matches.
 * - An empty query returns the original tree unchanged.
 *
 * Matching is presentation-only; permissions were already applied by the
 * caller through visibleNavigation.
 */
export function filterNavigationTree(
  items: NavigationItem[],
  query: string,
  getLabel: (item: NavigationItem) => string,
): NavigationItem[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return items

  return items.flatMap((item) => {
    if (getLabel(item).toLowerCase().includes(needle)) return [item]

    if (!item.children) return []

    const children = filterNavigationTree(item.children, query, getLabel)
    return children.length > 0 ? [{ ...item, children }] : []
  })
}
