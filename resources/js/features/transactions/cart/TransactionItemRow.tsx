import React, { useEffect, useRef, useState } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCurrency, formatUnitPrice } from '@/lib/format'
import { describeLineDiscount, isLineDiscounted, type LineDiscount } from '@/domain/transactions/line-discount'
import UnitSelector from '@/features/products/UnitSelector'

export interface TransactionLine {
  id: string
  productId: string
  name: string
  /** Secondary line, e.g. the SKU or the base unit. */
  detail?: string
  /** The unit options for this line. */
  units: { id: string; label: string }[]
  /** The unit currently selected. */
  unitId: string
  /** The quantity expressed in the selected unit. */
  quantity: number
  /** The quantity step for the selected unit. */
  step: number
  /** The price of one selected unit. */
  unitPrice: number
  /** The line total. */
  total: number
  /** The discount on this line, by percentage or flat amount. */
  discount: LineDiscount
}

interface TransactionItemRowProps {
  line: TransactionLine
  index: number
  onQuantityChange: (delta: number) => void
  onQuantityInput?: (value: number) => void
  onUnitChange: (unitId: string) => void
  onPriceClick?: () => void
  onDiscountClick?: () => void
  onRemove: () => void
  /** Whether the price may be edited. */
  canEditPrice?: boolean
  /** Whether a per-line discount may be edited. */
  canEditDiscount?: boolean
  className?: string
}

/**
 * One line of a transaction, on the desktop table.
 *
 * POS and Purchase Bill both show a product, a unit, a quantity and an amount;
 * only the labels differ (price vs cost) and only Purchase has a cost. This
 * component owns the shared shape so the two screens cannot drift apart.
 */
export function TransactionItemRow({
  line,
  index,
  onQuantityChange,
  onQuantityInput,
  onUnitChange,
  onPriceClick,
  onDiscountClick,
  onRemove,
  canEditPrice = false,
  canEditDiscount = false,
  className,
}: TransactionItemRowProps) {
  return (
    <tr className={cn('border-b border-border transition-colors hover:bg-muted/20', className)}>
      <td className="w-10 px-3 py-2 text-center text-xs text-muted-foreground">{index + 1}</td>

      <td className="min-w-0 px-3 py-2">
        <div className="truncate text-sm font-medium text-foreground">{line.name}</div>
        {line.detail && (
          <div className="truncate text-[10px] text-muted-foreground">{line.detail}</div>
        )}
      </td>

      <td className="w-28 px-3 py-2">
        <UnitSelector
          options={line.units}
          value={line.unitId}
          onChange={onUnitChange}
        />
      </td>

      <td className="w-24 px-3 py-2 text-center">
        <div className="flex items-center justify-center gap-0.5">
          <button
            type="button"
            onClick={() => onQuantityChange(-line.step)}
            aria-label={`Decrease quantity of ${line.name}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Minus className="size-3" />
          </button>

          <QuantityInput
            value={line.quantity}
            step={line.step}
            onCommit={onQuantityInput}
            ariaLabel={`Quantity of ${line.name}`}
          />

          <button
            type="button"
            onClick={() => onQuantityChange(line.step)}
            aria-label={`Increase quantity of ${line.name}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-3" />
          </button>
        </div>
      </td>

      <td className="w-24 px-3 py-2 text-right">
        {canEditPrice && onPriceClick ? (
          <button
            type="button"
            onClick={onPriceClick}
            className="rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums transition-colors hover:bg-muted/50"
            title="Click to edit the price"
          >
            {formatUnitPrice(line.unitPrice)}
          </button>
        ) : (
          <span className="px-1.5 text-sm font-semibold tabular-nums">
            {formatUnitPrice(line.unitPrice)}
          </span>
        )}
      </td>

      {onDiscountClick && (
        <td className="w-20 px-3 py-2 text-right">
          <button
            type="button"
            onClick={onDiscountClick}
            disabled={!canEditDiscount}
            className={cn(
              'rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums transition-colors hover:bg-muted/50 disabled:pointer-events-none disabled:opacity-60',
              isLineDiscounted(line.discount) ? 'text-amber-600' : 'text-muted-foreground',
            )}
            title="Click to set the discount"
          >
            {describeLineDiscount(line.discount)}
          </button>
        </td>
      )}

      <td className="w-28 px-3 py-2 text-right">
        <span
          className={cn(
            'text-sm font-bold tabular-nums',
            line.total > 0 ? 'text-foreground' : 'text-red-500',
          )}
        >
          {formatCurrency(line.total)}
        </span>
      </td>

      <td className="w-10 px-3 py-2 text-center">
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${line.name}`}
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-500"
          title="Remove item"
        >
          <Trash2 className="size-3.5" />
        </button>
      </td>
    </tr>
  )
}

interface QuantityInputProps {
  value: number
  step: number
  onCommit?: (value: number) => void
  ariaLabel: string
}

/**
 * The quantity cell.
 *
 * Controlled by the caller, so the value on screen is always the value in the
 * cart — the uncontrolled version drifted out of sync after a unit change.
 */
function QuantityInput({ value, step, onCommit, ariaLabel }: QuantityInputProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) setDraft(String(value))
  }, [value, editing])

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  const commit = () => {
    const parsed = parseFloat(draft)
    setEditing(false)
    if (!Number.isFinite(parsed) || parsed <= 0 || !onCommit) {
      setDraft(String(value))
      return
    }
    onCommit(parsed)
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="number"
        aria-label={ariaLabel}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            setEditing(false)
            setDraft(String(value))
          }
        }}
        className="h-7 w-16 rounded border border-primary bg-background text-center text-sm font-bold tabular-nums outline-none"
        min="0.001"
        step={step < 1 ? '0.1' : '1'}
        autoFocus
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      aria-label={ariaLabel}
      className="h-7 w-10 rounded text-center text-sm font-semibold tabular-nums transition-colors hover:bg-muted/50"
    >
      {value}
    </button>
  )
}
