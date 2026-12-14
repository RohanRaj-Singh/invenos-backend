/**
 * Pure helpers behind PickerSheet.
 *
 * Kept free of React and DOM so filtering and keyboard traversal can be tested
 * directly by Node.
 */

export function isItemDisabled<T>(item: T, isDisabled?: (item: T) => boolean): boolean {
  return isDisabled ? isDisabled(item) : false
}

/** Case-insensitive contains filter over a caller-provided search string. */
export function filterPickerItems<T>(
  items: readonly T[],
  query: string,
  getSearchText: (item: T) => string,
): readonly T[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return items

  return items.filter((item) => getSearchText(item).toLowerCase().includes(needle))
}

/** First selectable index, or -1 when every item is disabled/empty. */
export function firstEnabledIndex<T>(
  items: readonly T[],
  isDisabled?: (item: T) => boolean,
): number {
  return items.findIndex((item) => !isItemDisabled(item, isDisabled))
}

/** Last selectable index, or -1 when every item is disabled/empty. */
export function lastEnabledIndex<T>(
  items: readonly T[],
  isDisabled?: (item: T) => boolean,
): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (!isItemDisabled(items[index], isDisabled)) return index
  }
  return -1
}

/**
 * Next selectable index in a direction, wrapping at both ends.
 * `from` may be -1 when nothing is active yet.
 */
export function nextEnabledIndex<T>(
  items: readonly T[],
  from: number,
  direction: 1 | -1,
  isDisabled?: (item: T) => boolean,
): number {
  if (items.length === 0) return -1

  let index = from < 0 ? (direction === 1 ? -1 : 0) : from
  for (let step = 0; step < items.length; step += 1) {
    index = (index + direction + items.length) % items.length
    if (!isItemDisabled(items[index], isDisabled)) return index
  }
  return -1
}
