import { useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface CategoryItem {
  id: number
  name: string
}

export type ArchivedFilter = 'active' | 'archived' | 'all'

export interface ProductFiltersProps {
  search: string
  onSearchChange: (v: string) => void
  category: string
  onCategoryChange: (v: string) => void
  stockStatus: string
  onStockStatusChange: (v: string) => void
  completionStatus?: 'all' | 'complete' | 'incomplete'
  onCompletionStatusChange?: (v: 'all' | 'complete' | 'incomplete') => void
  archived?: ArchivedFilter
  onArchivedChange?: (v: ArchivedFilter) => void
  categories?: CategoryItem[]
  catalogMode?: boolean
}

const STOCK_STATUSES = [
  { value: 'all', label: 'All' },
  { value: 'in-stock', label: 'In Stock' },
  { value: 'low-stock', label: 'Low Stock' },
  { value: 'out-of-stock', label: 'Out of Stock' },
  { value: 'not-tracked', label: 'Not Tracked' },
]

export default function ProductFilters({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  stockStatus,
  onStockStatusChange,
  completionStatus = 'all',
  onCompletionStatusChange,
  archived = 'active',
  onArchivedChange,
  categories = [],
  catalogMode = false,
}: ProductFiltersProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false)

  const hasFilters =
    !!search ||
    category !== 'all' ||
    (!catalogMode && stockStatus !== 'all') ||
    completionStatus !== 'all' ||
    archived !== 'active'

  const advancedCount =
    (category !== 'all' ? 1 : 0) +
    (archived !== 'active' ? 1 : 0) +
    (completionStatus !== 'all' ? 1 : 0)

  const clearAll = () => {
    onSearchChange('')
    onCategoryChange('all')
    onStockStatusChange('all')
    onCompletionStatusChange?.('all')
    onArchivedChange?.('active')
  }

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search products by name, SKU, or barcode..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-10 pl-9 pr-9 rounded-xl border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30 transition-colors"
        />
        {search && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* Primary filters. Stock status is quantity; catalog mode hides it. */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <FilterGroup
          label="Stock"
          options={STOCK_STATUSES}
          value={stockStatus}
          onChange={onStockStatusChange}
          disabled={catalogMode}
        />

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 shrink-0 sm:ml-auto"
          onClick={() => setAdvancedOpen((value) => !value)}
          aria-expanded={advancedOpen}
        >
          <SlidersHorizontal className="size-3.5" />
          Advanced
          {advancedCount > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
              {advancedCount}
            </span>
          )}
        </Button>
      </div>

      {/* Advanced filters: category, archive, completeness */}
      {advancedOpen && (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3 sm:flex-row sm:items-center sm:gap-4">
          <FilterGroup
            label="Category"
            options={[
              { value: 'all', label: 'All' },
              ...categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
            ]}
            value={category}
            onChange={onCategoryChange}
          />

          {!catalogMode && (
            <FilterGroup
              label="Archive"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'archived', label: 'Archived' },
                { value: 'all', label: 'Both' },
              ]}
              value={archived}
              onChange={(value) => onArchivedChange?.(value as ArchivedFilter)}
            />
          )}

          {onCompletionStatusChange && (
            <FilterGroup
              label="Detail"
              options={[
                { value: 'all', label: 'All' },
                { value: 'complete', label: 'Complete' },
                { value: 'incomplete', label: 'Needs attention' },
              ]}
              value={completionStatus}
              onChange={(value) => onCompletionStatusChange(value as 'all' | 'complete' | 'incomplete')}
            />
          )}
        </div>
      )}

      {hasFilters && (
        <button
          onClick={clearAll}
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
        >
          Clear all filters
        </button>
      )}
    </div>
  )
}

function FilterGroup({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  if (disabled) return null

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            active={value === option.value}
            onClick={() => onChange(option.value)}
          />
        ))}
      </div>
    </div>
  )
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
        active
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-background text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
    </button>
  )
}
