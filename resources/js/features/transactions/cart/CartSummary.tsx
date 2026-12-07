import { formatCurrency } from '@/lib/format'
import { DiscountInput, type DiscountMode } from '@/features/transactions/cart/DiscountInput'

interface SummaryProps {
  subtotal: number
  discount: number
  discountPercent: string
  discountMode: DiscountMode
  grandTotal: number
  onDiscountChange: (v: number) => void
  onPercentChange: (v: string) => void
  onDiscountModeChange: (mode: DiscountMode) => void
}

export function TransactionSummary({
  subtotal,
  discount,
  discountPercent,
  discountMode,
  grandTotal,
  onDiscountChange,
  onPercentChange,
  onDiscountModeChange,
}: SummaryProps) {
  return (
    <div className="flex justify-end mt-4">
      <div className="w-72 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-semibold text-foreground">
            {formatCurrency(subtotal)}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm gap-3">
          <span className="text-muted-foreground shrink-0">Discount</span>
          <DiscountInput
            subtotal={subtotal}
            discount={discount}
            discountPercent={discountPercent}
            mode={discountMode}
            onModeChange={onDiscountModeChange}
            onDiscountChange={onDiscountChange}
            onPercentChange={onPercentChange}
          />
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <span className="text-base font-bold text-foreground">Grand Total</span>
          <span className="text-lg font-bold text-foreground tabular-nums">
            {formatCurrency(grandTotal)}
          </span>
        </div>
      </div>
    </div>
  )
}
