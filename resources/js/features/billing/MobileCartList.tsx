import { useEffect, useRef, useState } from 'react'
import { Minus, MoreVertical, Package, Plus, Trash2 } from 'lucide-react'
import { formatCurrency, formatUnitPrice } from '@/lib/format'
import { cn } from '@/lib/utils'
import UnitSelector from '@/features/products/UnitSelector'
import { MobileActionSheet, type ActionSheetItem } from '@/features/mobile'
import { LineDiscountEditor } from '@/features/transactions/cart/LineDiscountEditor'
import { isLineDiscounted, type LineDiscount } from '@/domain/transactions/line-discount'

export interface MobileCartItem {
  id: string
  /** Stable product ID used for price/unit change callbacks */
  productId?: string
  productName: string
  packName?: string
  baseUnitName?: string
  unitQty?: number
  quantity: number
  unitCost: number
  totalCost: number
  /** Selling units for the unit selector (optional) */
  sellingUnits?: { id: string; name: string }[]
  /** Custom measurement options (optional) */
  customUnits?: { id: string; label: string }[]
  /** Currently selected unit id (optional) */
  selectedUnitId?: string
  /** The discount on this line, by percentage or flat amount. */
  discount?: LineDiscount
}

interface MobileCartListProps {
  items: MobileCartItem[]
  costLabel?: string
  onUpdateQty: (itemId: string, delta: number) => void
  onRemove: (itemId: string) => void
  /** Called when user selects a different unit (optional) */
  onChangeUnit?: (itemId: string, unitId: string) => void
  /** Called when user changes the unit price (optional) */
  onPriceChange?: (itemId: string, newPrice: number) => void
  /** Called when user changes the per-line discount (optional) */
  onDiscountChange?: (itemId: string, discount: LineDiscount) => void
  /**
   * Quantity increment for a given item. Callers must supply the unit-aware
   * step (domain/products/unit-stepping.ts) — a gram-based line must move in
   * 10s, not 1s. Defaults to 1 for callers with no unit concept.
   */
  getStep?: (item: MobileCartItem) => number
}

/** Inline quantity editor (tap-to-edit, supports custom values like 0.2 for kg) */
function EditableQty({ value, onSave }: { value: number; onSave: (v: number) => void }) {
  const [editing, setEditing] = useState(false)
  const [input, setInput] = useState(String(value))
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => { if (editing) ref.current?.focus() }, [editing])
  useEffect(() => { if (!editing) setInput(String(value)) }, [value, editing])

  if (editing) {
    return (
      <input ref={ref} type="number" value={input} step="any"
        onChange={(e) => setInput(e.target.value)}
        onBlur={() => { const v = parseFloat(input); if (!isNaN(v) && v > 0) onSave(v); setEditing(false) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { const v = parseFloat(input); if (!isNaN(v) && v > 0) onSave(v); setEditing(false) }
          if (e.key === 'Escape') setEditing(false)
        }}
        className="w-14 h-11 text-center text-sm font-bold rounded-lg border border-primary bg-background outline-none tabular-nums"
        autoFocus
      />
    )
  }

  return (
    <button onClick={() => { setEditing(true); setInput(String(value)) }}
      className="w-12 h-11 flex items-center justify-center text-sm font-semibold tabular-nums hover:bg-muted/50 rounded-lg transition-colors border border-dashed border-transparent hover:border-border"
    >
      {value}
    </button>
  )
}

/** Inline price editor (tap-to-edit) */
function EditablePrice({ value, onSave, label }: { value: number; onSave: (v: number) => void; label?: string }) {
  const [editing, setEditing] = useState(false)
  const [input, setInput] = useState(String(value))
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => { if (editing) ref.current?.focus() }, [editing])
  useEffect(() => { if (!editing) setInput(String(value)) }, [value, editing])

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        {label && <span className="text-xs text-muted-foreground">{label}</span>}
        <input
          ref={ref}
          type="number"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onBlur={() => { const v = parseFloat(input); if (!isNaN(v) && v > 0) onSave(v); setEditing(false) }}
          onKeyDown={(e) => { if (e.key === 'Enter') { const v = parseFloat(input); if (!isNaN(v) && v > 0) onSave(v); setEditing(false) } if (e.key === 'Escape') setEditing(false) }}
          className="w-20 h-11 px-2 rounded border border-primary bg-background text-sm font-semibold text-right outline-none tabular-nums"
          autoFocus
        />
      </div>
    )
  }

  return (
    <button onClick={() => setEditing(true)}
      className="inline-flex min-h-11 items-center text-sm font-semibold tabular-nums hover:bg-muted/50 px-1.5 rounded transition-colors"
    >
      {formatUnitPrice(value)}
    </button>
  )
}

/**
 * Card-based cart items for mobile (< 640px).
 * Supports inline quantity stepper, unit selector, editable price, per-line
 * discount, and a contextual action sheet for the rest.
 */
export default function MobileCartList({
  items, costLabel = 'Cost', onUpdateQty, onRemove, onChangeUnit, onPriceChange,
  onDiscountChange, getStep,
}: MobileCartListProps) {
  // The action sheet is one surface for the whole list: only one line can be
  // acting at a time, so a single sheet avoids a dialog per row.
  const [actionItem, setActionItem] = useState<MobileCartItem | null>(null)
  const [discountItem, setDiscountItem] = useState<MobileCartItem | null>(null)

  if (items.length === 0) return null

  const actionsFor = (item: MobileCartItem): ActionSheetItem[] => {
    const actions: ActionSheetItem[] = []

    if (onDiscountChange) {
      actions.push({
        label: 'Set discount',
        description: isLineDiscounted(item.discount)
          ? `Currently ${item.discount!.mode === 'pct' ? `${item.discount!.value}%` : `Rs ${item.discount!.value}`}`
          : 'No discount on this line',
        onSelect: () => setDiscountItem(item),
      })
    }

    actions.push({
      label: 'Remove from bill',
      description: item.productName,
      destructive: true,
      onSelect: () => onRemove(item.id),
    })

    return actions
  }

  return (
    <div className="space-y-3 pb-4">
      {items.map((item) => {
        const hasUnitOptions = item.sellingUnits && item.sellingUnits.length > 0
        // Unit-aware: a weight/volume line steps by 10 g rather than 1 g.
        const step = getStep?.(item) ?? 1
        const hasLineDiscount = isLineDiscounted(item.discount)

        return (
          <div key={item.id} className="rounded-xl border border-border bg-card overflow-hidden">
            {/* Product header */}
            <div className="flex items-start justify-between p-3 pb-2">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <div className="size-8 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5">
                  <Package className="size-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-foreground leading-snug break-words">{item.productName}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {item.packName || 'Unit'}
                    {item.baseUnitName && ` · ${item.baseUnitName}`}
                    {hasLineDiscount && (
                      <span className="ml-1 font-medium text-amber-600">
                        · {item.discount!.mode === 'pct' ? `${item.discount!.value}%` : `Rs ${item.discount!.value}`} off
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 ml-2">
                {/* Contextual actions for this line. A sheet rather than a row
                    of small icons: on a 360px screen there is no room for
                    them, and the sheet gives each one a 48px target. */}
                {(onDiscountChange || onPriceChange) && (
                  <button
                    onClick={() => setActionItem(item)}
                    aria-label={`More actions for ${item.productName}`}
                    className="flex items-center justify-center size-11 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <MoreVertical className="size-4" />
                  </button>
                )}
                <button
                  onClick={() => onRemove(item.id)}
                  className="flex items-center justify-center size-11 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-500 transition-colors"
                  aria-label={`Remove ${item.productName}`}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Adaptive unit control: text at one unit, pills at two, select above. */}
            {hasUnitOptions && onChangeUnit && (
              <div className="px-3 pb-2">
                <UnitSelector
                  options={[
                    ...item.sellingUnits!.map((su) => ({ id: su.id, label: su.name })),
                    ...(item.customUnits ?? []).map((cu) => ({ id: cu.id, label: cu.label })),
                  ]}
                  value={item.selectedUnitId || ''}
                  onChange={(unitId) => onChangeUnit(item.productId || item.id, unitId)}
                />
              </div>
            )}

            {/* Qty stepper + cost row */}
            <div className="flex items-center justify-between px-3 pb-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onUpdateQty(item.id, -step)}
                  className="flex items-center justify-center size-11 rounded-lg border border-input bg-background text-muted-foreground hover:text-foreground hover:border-ring transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus className="size-3.5" />
                </button>
                <EditableQty value={item.quantity} onSave={(v) => onUpdateQty(item.id, v - item.quantity)} />
                <button
                  onClick={() => onUpdateQty(item.id, step)}
                  className="flex items-center justify-center size-11 rounded-lg border border-input bg-background text-muted-foreground hover:text-foreground hover:border-ring transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>

              {/* Price (tap-to-edit when onPriceChange provided) */}
              <div className="text-right">
                <div className="text-[10px] text-muted-foreground">{costLabel}</div>
                {onPriceChange ? (
                  <EditablePrice value={item.unitCost} onSave={(v) => onPriceChange(item.productId || item.id, v)} />
                ) : (
                  <div className="text-sm font-semibold tabular-nums">{formatUnitPrice(item.unitCost)}</div>
                )}
              </div>
            </div>

            {/* Total row */}
            <div className={cn('flex items-center justify-between px-3 py-2.5 border-t border-border', hasLineDiscount ? 'bg-amber-50/50 dark:bg-amber-500/5' : 'bg-muted/30')}>
              <span className="text-xs text-muted-foreground font-medium">Line Total</span>
              <span className="text-sm font-bold text-foreground tabular-nums">{formatCurrency(item.totalCost)}</span>
            </div>
          </div>
        )
      })}

      {/* One sheet for whichever line is acting. */}
      <MobileActionSheet
        open={actionItem !== null}
        onOpenChange={(open) => { if (!open) setActionItem(null) }}
        title={actionItem?.productName ?? 'Line actions'}
        description="Choose what to do with this line."
        actions={actionItem ? actionsFor(actionItem) : []}
      />

      {/* The per-line discount editor. */}
      {discountItem && onDiscountChange && (
        <LineDiscountEditor
          open={discountItem !== null}
          onOpenChange={(open) => { if (!open) setDiscountItem(null) }}
          productName={discountItem.productName}
          lineTotal={discountItem.totalCost}
          discount={discountItem.discount ?? { mode: 'pct', value: 0 }}
          onApply={(discount) => onDiscountChange(discountItem.id, discount)}
        />
      )}
    </div>
  )
}
