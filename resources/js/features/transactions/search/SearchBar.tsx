import { useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react'
import { Search, X, Plus } from 'lucide-react'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { MobileLoadingState } from '@/features/mobile'
import { ShortcutHint } from '@/features/transactions/keyboard/ShortcutHint'

interface SearchResult {
  id: string
  name: string
  sku: string
  sellingUnits?: { name: string; salePrice?: number }[]
  selling_units?: { name: string; sale_price?: number }[]
}

interface SearchBarProps {
  search: string
  onSearchChange: (v: string) => void
  showResults: boolean
  onShowResultsChange: (v: boolean) => void
  results: SearchResult[]
  onAddProduct: (product: SearchResult) => void
  placeholder?: string
  /** Shown when the query matches nothing, so the operator is never stuck. */
  onCreateProduct?: (query: string) => void
  /** Enter with no results yet, e.g. an immediate barcode lookup. */
  onSubmit?: (query: string) => void
  /** True while the results are being fetched. */
  loading?: boolean
}

export interface TransactionSearchBarHandle {
  focus: () => void
}

export const TransactionSearchBar = forwardRef<TransactionSearchBarHandle, SearchBarProps>(function TransactionSearchBar({
  search,
  onSearchChange,
  showResults,
  onShowResultsChange,
  results,
  onAddProduct,
  placeholder = 'Search product by name or SKU...',
  onCreateProduct,
  onSubmit,
  loading = false,
}, ref) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [highlighted, setHighlighted] = useState(0)

  // The pages called `.focus()` on a ref that was never attached, so "return to
  // search after a sale" was a silent no-op.
  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
  }), [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Ctrl/Cmd+Enter belongs to the checkout shortcut, not to "add the
    // highlighted product": without this the same keystroke both added a line
    // and opened the confirm dialog.
    if (e.ctrlKey || e.metaKey) return

    if (e.key === 'Enter' && search.trim()) {
      e.preventDefault()
      if (showResults && results[highlighted]) {
        onAddProduct(results[highlighted])
        setHighlighted(0)
      } else {
        onSubmit?.(search.trim())
      }
      return
    }

    if (!showResults || results.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlighted((prev) => (prev + 1) % results.length)
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlighted((prev) => (prev - 1 + results.length) % results.length)
      return
    }
    if (e.key === 'Escape') {
      onSearchChange('')
      onShowResultsChange(false)
      setHighlighted(0)
    }
  }

  const handleChange = (value: string) => {
    onSearchChange(value)
    onShowResultsChange(!!value.trim())
    setHighlighted(0)
  }

  return (
    <div className="px-5 py-3 bg-card shrink-0 relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          value={search}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => {
            if (search.trim()) onShowResultsChange(true)
          }}
          onBlur={() => {
            setTimeout(() => onShowResultsChange(false), 150)
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full h-10 pl-10 pr-14 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring transition-colors"
        />
        {/* Discoverability: the F2 hint sits on the field it acts on, and
            disappears once there is text to clear. */}
        {!search && (
          <ShortcutHint
            keys="F2"
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
          />
        )}
        {search && (
          <button
            onClick={() => {
              onSearchChange('')
              onShowResultsChange(false)
              setHighlighted(0)
              inputRef.current?.focus()
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center size-6 rounded-md hover:bg-muted text-muted-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {showResults && results.length > 0 && (
        <div
          role="listbox"
          // Bounded and scrollable: with 8 results the list is taller than the
          // space between the search bar and the keyboard, and `overflow-hidden`
          // silently cut the last entries off.
          className="absolute left-5 right-5 top-full mt-1 z-50 max-h-[min(60vh,20rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-popover shadow-lg"
        >
          {results.map((product, idx) => (
            <button
              key={product.id}
              role="option"
              aria-selected={idx === highlighted}
              onMouseDown={(e) => {
                e.preventDefault()
                onAddProduct(product)
                setHighlighted(0)
              }}
              onMouseEnter={() => setHighlighted(idx)}
              className={cn(
                'flex items-center gap-3 w-full px-3 py-2.5 text-left transition-colors',
                idx === highlighted
                  ? 'bg-muted'
                  : 'hover:bg-muted/50'
              )}
            >
              <div className="flex items-center justify-center size-8 rounded-lg bg-muted text-muted-foreground shrink-0">
                <Plus className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground truncate">
                  {product.name}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {product.sku}
                  {(() => {
                    const unit = product.sellingUnits?.[0] ?? product.selling_units?.[0]
                    if (!unit) return null
                    const price = (unit as any).salePrice ?? (unit as any).sale_price
                    return (
                      <>
                        {' '}
                        · {unit.name} ·{' '}
                        {formatCurrency(price ?? 0)}
                      </>
                    )
                  })()}
                </div>
              </div>
              {idx === highlighted && (
                <kbd className="hidden sm:inline-flex items-center px-1 py-0.5 text-[9px] text-muted-foreground bg-muted rounded font-sans">
                  ⏎
                </kbd>
              )}
            </button>
          ))}
        </div>
      )}

      {/* The results are still being fetched: show placeholders rather than an
          empty box that looks like "nothing matched". */}
      {showResults && loading && (
        <div className="absolute left-5 right-5 top-full mt-1 z-50 rounded-xl border border-border bg-popover p-3 shadow-lg">
          <MobileLoadingState rows={3} label="Searching" compact />
        </div>
      )}

      {/* Nothing matched: offer to create it instead of showing an empty box. */}
      {showResults && !loading && results.length === 0 && search.trim() !== '' && onCreateProduct && (
        <div className="absolute left-5 right-5 top-full mt-1 z-50 overflow-hidden rounded-xl border border-border bg-popover shadow-lg">
          <div className="px-3 py-2 text-xs text-muted-foreground">
            No product matches “{search.trim()}”
          </div>
          <button
            type="button"
            // MouseDown for the same reason the result rows use it: the input's
            // blur would otherwise close this panel before the click lands.
            onMouseDown={(e) => {
              e.preventDefault()
              onCreateProduct(search.trim())
            }}
            className="flex w-full items-center gap-2 border-t border-border px-3 py-2.5 text-left text-xs font-medium text-primary transition-colors hover:bg-primary/5"
          >
            <Plus className="size-3.5" />
            <span>Create “{search.trim()}”</span>
          </button>
        </div>
      )}
    </div>
  )
})
