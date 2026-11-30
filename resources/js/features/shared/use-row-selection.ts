import { useCallback, useMemo, useState } from 'react'

/**
 * Row selection for list pages.
 *
 * IDs are kept in a plain array so they can be posted straight to a bulk
 * endpoint. "Select all" only covers the rows currently rendered — the sales
 * list is paginated, so selecting across pages would be misleading.
 */
export function useRowSelection<T extends { id: number }>(rows: T[]) {
  const [selected, setSelected] = useState<number[]>([])

  const toggle = useCallback((id: number) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }, [])

  const clear = useCallback(() => setSelected([]), [])

  const visibleIds = useMemo(() => rows.map((r) => r.id), [rows])

  // Keep only ids still visible, so a filter change cannot leave a phantom
  // selection that the user can no longer see.
  const active = useMemo(
    () => selected.filter((id) => visibleIds.includes(id)),
    [selected, visibleIds]
  )

  const allSelected = visibleIds.length > 0 && active.length === visibleIds.length

  const toggleAll = useCallback(() => {
    setSelected((prev) => {
      const current = prev.filter((id) => visibleIds.includes(id))
      return current.length === visibleIds.length ? [] : visibleIds
    })
  }, [visibleIds])

  const isSelected = useCallback((id: number) => active.includes(id), [active])

  return {
    selected: active,
    isSelected,
    toggle,
    toggleAll,
    clear,
    allSelected,
    someSelected: active.length > 0,
  }
}
