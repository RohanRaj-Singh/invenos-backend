import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { MobileBottomSheet } from './MobileBottomSheet'
import { MobileEmptyState } from './MobileEmptyState'
import { MobileLoadingState } from './MobileLoadingState'
import { filterPickerItems, firstEnabledIndex, lastEnabledIndex, nextEnabledIndex } from './picker-sheet-core'

export interface PickerSheetRenderState {
  selected: boolean
  disabled: boolean
}

export interface PickerSheetProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  items: readonly T[]

  /** Stable identity for selection and React keys. */
  getKey: (item: T) => string
  getLabel: (item: T) => string
  /** Optional secondary line, e.g. phone number, SKU or balance. */
  getSubtitle?: (item: T) => string | undefined
  /** Text used by local search. Defaults to getLabel. */
  getSearchText?: (item: T) => string

  selectedKey?: string | null
  onSelect: (item: T) => void

  searchable?: boolean
  /**
   * Controlled search. Supply both `searchValue` and `onSearchChange` for
   * server-backed search; the component then stops filtering locally and the
   * consumer owns debouncing and request sequencing.
   */
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string

  loading?: boolean
  emptyMessage?: string

  /** Replaces the row content, not the row element. */
  renderItem?: (item: T, state: PickerSheetRenderState) => React.ReactNode
  isDisabled?: (item: T) => boolean

  onClear?: () => void
  clearLabel?: string
  /** Extra content under the list, e.g. an inline create action. */
  footer?: React.ReactNode
  className?: string
}

const rowClass =
  'flex min-h-11 w-full items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/**
 * Mobile-first record picker built on the Base UI Drawer.
 *
 * Domain concerns stay outside: it performs no requests, owns no pagination,
 * and knows nothing about products, parties or warehouses. The consumer
 * supplies items, identity, labels and the selection callback.
 *
 * This is the mobile presentation. Desktop keeps its existing Select/Combobox
 * until a later migration.
 */
export function PickerSheet<T>({
  open,
  onOpenChange,
  title,
  description,
  items,
  getKey,
  getLabel,
  getSubtitle,
  getSearchText,
  selectedKey,
  onSelect,
  searchable = true,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  loading = false,
  emptyMessage = 'No records available.',
  renderItem,
  isDisabled,
  onClear,
  clearLabel = 'Clear selection',
  footer,
  className,
}: PickerSheetProps<T>) {
  const [internalQuery, setInternalQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([])
  const searchRef = useRef<HTMLInputElement>(null)

  const isRemoteSearch = searchValue !== undefined && onSearchChange !== undefined
  const query = isRemoteSearch ? searchValue : internalQuery
  const disabledFor = (item: T) => isDisabled?.(item) ?? false

  const visibleItems = useMemo(() => {
    if (!searchable || isRemoteSearch) return items
    return filterPickerItems(items, query, getSearchText ?? getLabel)
  }, [items, query, searchable, isRemoteSearch, getSearchText, getLabel])

  const resolvedActiveIndex = (() => {
    if (visibleItems.length === 0) return -1
    if (
      activeIndex >= 0 &&
      activeIndex < visibleItems.length &&
      !disabledFor(visibleItems[activeIndex])
    ) {
      return activeIndex
    }
    return firstEnabledIndex(visibleItems, disabledFor)
  })()

  const setQuery = (value: string) => {
    if (isRemoteSearch) onSearchChange?.(value)
    else setInternalQuery(value)
  }

  const clearSearch = () => setQuery('')

  const moveActive = (direction: 1 | -1) => {
    const next = nextEnabledIndex(visibleItems, resolvedActiveIndex, direction, disabledFor)
    if (next < 0) return
    setActiveIndex(next)
    rowRefs.current[next]?.focus()
  }

  const focusIndex = (index: number) => {
    if (index < 0) return
    setActiveIndex(index)
    rowRefs.current[index]?.focus()
  }

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusIndex(firstEnabledIndex(visibleItems, disabledFor))
    } else if (event.key === 'End') {
      event.preventDefault()
      focusIndex(lastEnabledIndex(visibleItems, disabledFor))
    }
  }

  // On open: reset search, seed the active row and move focus in. Runs only on
  // the open transition so later list updates do not steal focus.
  useEffect(() => {
    if (!open) {
      setInternalQuery('')
      setActiveIndex(-1)
      return
    }

    const selectedIndex = visibleItems.findIndex(
      (item) => getKey(item) === selectedKey && !disabledFor(item),
    )
    const initial = selectedIndex >= 0 ? selectedIndex : firstEnabledIndex(visibleItems, disabledFor)
    setActiveIndex(initial)

    const timer = window.setTimeout(() => {
      if (searchable) searchRef.current?.focus()
      else if (initial >= 0) rowRefs.current[initial]?.focus()
    }, 0)

    return () => window.clearTimeout(timer)
    // Deliberately only on the open transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleRowSelect = (item: T) => {
    if (disabledFor(item)) return
    onSelect(item)
    onOpenChange(false)
  }

  return (
    <MobileBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      className={className}
      bodyClassName="space-y-3"
    >
      {searchable && (
        <div className="sticky top-0 z-10 -mx-4 border-b border-border bg-popover px-4 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchRef}
              type="text"
              inputMode="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  moveActive(1)
                }
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              enterKeyHint="search"
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-12 text-base outline-none transition-colors focus:border-ring focus:ring-1 focus:ring-ring/30"
            />
            {query && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {onClear && selectedKey != null && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-11 w-full items-center gap-2 rounded-lg border border-border px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-4 shrink-0" />
          {clearLabel}
        </button>
      )}

      {loading ? (
        <MobileLoadingState rows={4} label="Loading records" />
      ) : visibleItems.length === 0 ? (
        <MobileEmptyState
          compact
          icon={<Search />}
          title={query ? 'No matches' : 'Nothing to select'}
          description={query ? `No results for "${query.trim()}".` : emptyMessage}
          action={
            query ? (
              <Button variant="outline" size="touch" onClick={clearSearch}>
                Show all records
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div role="listbox" aria-label={title} onKeyDown={handleListKeyDown}>
          {visibleItems.map((item, index) => {
            const key = getKey(item)
            const selected = key === selectedKey
            const disabled = disabledFor(item)

            return (
              <button
                key={key}
                ref={(element) => {
                  rowRefs.current[index] = element
                }}
                type="button"
                role="option"
                aria-selected={selected}
                disabled={disabled}
                tabIndex={index === resolvedActiveIndex ? 0 : -1}
                onFocus={() => setActiveIndex(index)}
                onClick={() => handleRowSelect(item)}
                className={cn(
                  rowClass,
                  selected
                    ? 'border-primary/30 bg-primary/5'
                    : 'hover:bg-muted/60',
                  disabled && 'cursor-not-allowed opacity-40',
                )}
              >
                {renderItem ? (
                  renderItem(item, { selected, disabled })
                ) : (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{getLabel(item)}</span>
                      {getSubtitle?.(item) && (
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {getSubtitle(item)}
                        </span>
                      )}
                    </span>
                    {selected && <Check className="size-4 shrink-0 text-primary" />}
                  </>
                )}
              </button>
            )
          })}
        </div>
      )}

      {footer}
    </MobileBottomSheet>
  )
}
