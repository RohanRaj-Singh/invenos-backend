import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { CheckCircle2 } from 'lucide-react'
import { formatCurrency } from '@/lib/format'
import { computeTenderSummary, resolveTendered, type TenderOutcome } from '@/domain/transactions/payment-domain'
import PaymentSummary from '@/features/transactions/payment/PaymentSummary'

interface ConfirmItem {
  name: string
  qty: number
  cost: number
  total: number
  unitName?: string
}

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  itemCount: number
  items?: ConfirmItem[]
  subtotal?: number
  discount?: number
  grandTotal: number
  amountPaid: string
  partyName: string | null
  showParty: boolean
  paymentMethod?: string
  title?: string
  actionLabel?: string
  /** Noun used in the summary rows, e.g. "Sale" or "Purchase". */
  documentLabel?: string
  /** Noun for the party, e.g. "Customer" or "Supplier". */
  partyLabel?: string
  onConfirm: () => void
  processing?: boolean
  /** What to do with cash received beyond the bill. */
  tenderOutcome?: TenderOutcome
}

export function ConfirmTransactionDialog({
  open,
  onOpenChange,
  itemCount,
  items,
  subtotal,
  discount = 0,
  grandTotal,
  amountPaid,
  partyName,
  showParty,
  paymentMethod,
  title = 'Confirm Sale',
  actionLabel = 'Confirm Sale',
  documentLabel = 'Sale',
  partyLabel = 'Customer',
  onConfirm,
  processing = false,
  tenderOutcome = 'change',
}: ConfirmDialogProps) {
  // Resolved identically to the drawer and the request: blank means "exactly the
  // bill". It used to show the full total here while the purchase request posted
  // nothing, so the dialog promised a paid bill and recorded an unpaid one.
  const tender = computeTenderSummary(
    resolveTendered(amountPaid, grandTotal),
    grandTotal,
    tenderOutcome,
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md gap-0 p-0">
        <DialogHeader className="p-5 pb-0">
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription className="text-xs">
            {showParty && partyName && `${partyLabel}: ${partyName}`}
            {paymentMethod && ` · ${paymentMethod}`}
          </DialogDescription>
        </DialogHeader>
        <div className="p-5 space-y-3">
          {items && items.length > 0 && (
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/30">
                    <th className="px-3 py-1.5 text-left text-[10px] font-semibold text-muted-foreground uppercase">Item</th>
                    <th className="px-3 py-1.5 text-center text-[10px] font-semibold text-muted-foreground uppercase w-12">Qty</th>
                    <th className="px-3 py-1.5 text-right text-[10px] font-semibold text-muted-foreground uppercase w-20">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="px-3 py-1.5 text-xs">
                        <span className="font-medium text-foreground">{item.name}</span>
                        {item.unitName && <span className="text-muted-foreground ml-1">· {item.unitName}</span>}
                      </td>
                      <td className="px-3 py-1.5 text-xs text-center tabular-nums">{item.qty}</td>
                      <td className="px-3 py-1.5 text-xs text-right font-medium tabular-nums">{formatCurrency(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="rounded-xl bg-muted/30 p-4 space-y-1.5 text-sm">
            {subtotal !== undefined && discount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
            )}
            {discount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span className="font-medium text-amber-600">-{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Grand Total</span>
              <span className="font-bold text-foreground">{formatCurrency(grandTotal)}</span>
            </div>
            {/* The same figures the drawer and the desktop bar show. */}
            <PaymentSummary
              className="mt-2 border-0 border-t border-border divide-y-0 px-0"
              grandTotal={grandTotal}
              received={tender.received}
              applied={tender.applied}
              change={tender.change}
              advance={tender.advance}
              outstanding={tender.outstanding}
              documentLabel={documentLabel}
              hideTotal
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 h-10" onClick={() => onOpenChange(false)}>
              Back
            </Button>
            <Button className="flex-1 h-10 gap-1.5 shadow-sm" disabled={processing} onClick={() => { onOpenChange(false); onConfirm() }}>
              <CheckCircle2 className="size-4" /> {processing ? 'Processing...' : actionLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
