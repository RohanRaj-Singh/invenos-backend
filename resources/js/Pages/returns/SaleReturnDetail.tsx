import { Link, router, usePage } from '@inertiajs/react'
import { ArrowLeft, ExternalLink, Printer, Receipt, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const STATUS_CLASSES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-muted text-muted-foreground',
  reversed: 'bg-red-50 text-red-700 border-red-200',
}

export default function SaleReturnDetailPage() {
  const { props } = usePage()
  const raw = (props as any).return

  if (!raw) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
        <div className="flex flex-col items-center justify-center py-24 text-sm text-muted-foreground">
          <RotateCcw className="size-12 text-muted-foreground/30 mb-4" />
          <h2 className="text-lg font-semibold text-foreground mb-1">Return Not Found</h2>
          <p className="mb-4">This return transaction doesn't exist.</p>
          <Link href="/sales/returns" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors">Back to Sale Returns</Link>
        </div>
      </div>
    )
  }

  const items = (raw.items || []).map((item: any) => ({
    id: item.id,
    productName: item.product_name,
    returnedQty: Number(item.quantity || 0),
    unitName: item.packaging_name || 'Unit',
    refundAmount: Number(item.total || 0),
    condition: item.restock ? 'resellable' : 'damaged',
  }))
  const totalUnits = items.reduce((sum: number, item: any) => sum + item.returnedQty, 0)
  const date = raw.return_date ? String(raw.return_date).slice(0, 10) : ''
  const contactName = raw.contact?.name || raw.reference?.customer_name || 'Walk-in Customer'
  const originalInvoice = raw.reference?.invoice_number

  const act = (action: 'complete' | 'cancel' | 'reverse') => {
    router.post(`/returns/${raw.id}/${action}`, {}, { preserveScroll: true })
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={() => router.visit('/sales/returns')} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="size-4" />
          <span>Back to Sale Returns</span>
        </button>
        <div className="flex items-center gap-2">
          {/* The return's print surface — profile selection and the browser's
              print dialog, not a print of this management screen. */}
          <Link href={`/returns/${raw.id}/print`} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors">
            <Printer className="size-3.5" /> Print
          </Link>
          {raw.reference_id && (
            <Link href={`/sales/${raw.reference_id}`} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors">
              <ExternalLink className="size-3.5" /> View Original Sale
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-start gap-4">
        <div className="size-12 sm:size-14 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 flex items-center justify-center shrink-0">
          <RotateCcw className="size-6 sm:size-7 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{raw.return_number}</h1>
            <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200 px-2 py-0 h-5 font-medium">Sale Return</Badge>
            <Badge variant="outline" className={cn('text-[10px] px-2 py-0 h-5 font-medium', STATUS_CLASSES[raw.status] || '')}>{raw.status}</Badge>
          </div>
          <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground flex-wrap">
            <span className="font-medium text-foreground">{contactName}</span>
            <span>·</span>
            <span>{formatDate(date)}</span>
            <span>·</span>
            <span>{raw.created_by}</span>
          </div>
          {originalInvoice && (
            <div className="mt-1">
              <Link href={`/sales/${raw.reference_id}`} className="text-xs text-primary hover:underline inline-flex items-center gap-1">
                <ExternalLink className="size-3" /> Original: {originalInvoice}
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Items Returned" value={`${items.length}`} />
        <StatCard label="Total Units" value={`${totalUnits}`} />
        <StatCard label="Total Refund" value={formatCurrency(Number(raw.refund_amount || 0))} bold />
        <StatCard label="Refund Method" value={raw.refund_method || '—'} positive />
      </div>

      <Card>
        <CardHeader><CardTitle>Returned Items ({items.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-1">
            <div className="grid grid-cols-12 gap-3 px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              <div className="col-span-5">Product</div>
              <div className="col-span-2 text-center">Returned</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-3 text-right">Refund</div>
            </div>
            {items.map((item: any) => (
              <div key={item.id} className="grid grid-cols-12 gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 transition-colors text-sm">
                <div className="col-span-5 font-medium text-foreground truncate">{item.productName}</div>
                <div className="col-span-2 text-center text-muted-foreground">{item.returnedQty} {item.unitName}</div>
                <div className="col-span-2 text-right text-muted-foreground">{formatCurrency(item.refundAmount / Math.max(1, item.returnedQty))}</div>
                <div className="col-span-3 text-right font-semibold text-amber-600 dark:text-amber-400">{formatCurrency(item.refundAmount)}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-border flex justify-between text-sm font-semibold px-3">
            <span>Total Return Value</span>
            <span className="text-amber-600 dark:text-amber-400">{formatCurrency(Number(raw.grand_total || 0))}</span>
          </div>
        </CardContent>
      </Card>

      {raw.status === 'pending' && (
        <div className="flex items-center justify-end gap-2">
          <ButtonAction variant="outline" onClick={() => act('cancel')}>Cancel Return</ButtonAction>
          <ButtonAction onClick={() => act('complete')}>Complete Return</ButtonAction>
        </div>
      )}
      {raw.status === 'completed' && (
        <div className="flex items-center justify-end">
          <ButtonAction variant="outline" onClick={() => act('reverse')}>Reverse Return</ButtonAction>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, bold, positive }: { label: string; value: string; bold?: boolean; positive?: boolean }) {
  return (
    <Card size="sm">
      <CardContent className="p-4">
        <div className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">{label}</div>
        <div className={cn('text-lg tracking-tight', bold ? 'font-bold' : 'font-semibold', positive && 'text-emerald-600 dark:text-emerald-400')}>{value}</div>
      </CardContent>
    </Card>
  )
}

function ButtonAction({ children, onClick, variant }: { children: React.ReactNode; onClick: () => void; variant?: 'outline' }) {
  return (
    <button onClick={onClick} className={cn('px-4 py-2 text-sm font-medium rounded-lg transition-colors', variant === 'outline' ? 'border border-border hover:bg-muted' : 'bg-primary text-primary-foreground hover:bg-primary/90')}>
      {children}
    </button>
  )
}
