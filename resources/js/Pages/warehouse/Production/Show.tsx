import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { ArrowLeft, Factory, History, RotateCcw, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency, formatDate } from '@/lib/format'
import { usePermission } from '@/features/auth/PermissionGuard'
import { cn } from '@/lib/utils'

interface Entry {
  id: number
  entry_number: string
  production_date: string
  product?: { id: number; name: string; sku: string } | null
  quantity: number
  entered_quantity?: number | null
  entered_unit_name?: string | null
  conversion_factor?: number | null
  stock_unit_id?: string | null
  stock_unit_name?: string | null
  cost_per_entered_unit?: number | null
  base_cost: number
  packaging_cost: number
  labour_cost: number
  other_cost: number
  total_cost: number
  unit_cost: number
  status: string
  created_by?: string | null
  created_at?: string | null
  inventory_transaction_id?: number | null
  inventory_reference?: string | null
  posted_at?: string | null
  reversed_at?: string | null
  reversed_by?: string | null
  reverse_reason?: string | null
  notes?: string | null
}

export default function ProductionShow() {
  const { props } = usePage<any>()
  const entry: Entry = props.entry
  const canReverse = usePermission('warehouse', 'production.reverse')
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [processing, setProcessing] = useState(false)

  const reverse = () => {
    setProcessing(true)
    router.post(`/warehouse/production/${entry.id}/reverse`, { reason }, {
      preserveScroll: true,
      onSuccess: () => { setOpen(false); setReason('') },
      onFinish: () => setProcessing(false),
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Button variant="ghost" size="sm" className="-ml-2 gap-1.5" onClick={() => router.visit('/warehouse/production')}>
        <ArrowLeft className="size-3.5" /> Back to Production
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Factory className="size-5" /></div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">{entry.entry_number}</h1>
              <Badge variant="outline" className={cn('text-[10px]', entry.status === 'reversed' ? 'border-red-200 text-red-600' : 'border-emerald-200 text-emerald-600')}>{entry.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{entry.product?.name} · {entry.product?.sku}</p>
            <p className="text-xs text-muted-foreground">{formatDate(entry.production_date)} · created by {entry.created_by || '—'}</p>
          </div>
        </div>
        {entry.status === 'posted' && canReverse && (
          <Button variant="outline" className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50" onClick={() => setOpen(true)}>
            <RotateCcw className="size-4" /> Reverse entry
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Value label="Stock quantity" value={`${entry.quantity.toLocaleString()} ${entry.stock_unit_name ?? ''}`} />
        <Value label="Stock unit cost" value={formatCurrency(entry.unit_cost)} />
        <Value label="Total cost" value={formatCurrency(entry.total_cost)} />
        <Value label="Inventory ref" value={entry.inventory_reference || (entry.inventory_transaction_id ? `#${entry.inventory_transaction_id}` : '—')} mono />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Cost breakdown</CardTitle></CardHeader>
        <CardContent className="divide-y divide-border">
          <CostRow label="Base production cost" value={entry.base_cost} />
          <CostRow label="Packaging cost" value={entry.packaging_cost} />
          <CostRow label="Labour cost" value={entry.labour_cost} />
          <CostRow label="Other cost" value={entry.other_cost} />
          <div className="flex items-center justify-between pt-3 text-sm font-bold">
            <span>Total</span><span className="tabular-nums">{formatCurrency(entry.total_cost)}</span>
          </div>
          <div className="flex items-center justify-between pt-3 text-sm">
            <span className="text-muted-foreground">Per stock unit ({entry.quantity.toLocaleString()} {entry.stock_unit_name})</span>
            <span className="font-semibold tabular-nums">{formatCurrency(entry.unit_cost)}</span>
          </div>
          {entry.entered_quantity != null && entry.conversion_factor !== 1 && (
            <div className="flex items-center justify-between pt-2 text-sm">
              <span className="text-muted-foreground">Per entered unit ({entry.entered_quantity.toLocaleString()} {entry.entered_unit_name})</span>
              <span className="font-semibold tabular-nums">{formatCurrency(entry.cost_per_entered_unit ?? 0)}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {entry.entered_quantity != null && entry.conversion_factor !== 1 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Entered quantity</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {entry.entered_quantity.toLocaleString()} {entry.entered_unit_name} ={' '}
            <strong className="text-foreground">{entry.quantity.toLocaleString()} {entry.stock_unit_name}</strong>
            <span className="ml-2 text-xs">(1 {entry.entered_unit_name} = {entry.conversion_factor?.toLocaleString()} {entry.stock_unit_name})</span>
          </CardContent>
        </Card>
      )}

      {entry.notes && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Notes</CardTitle></CardHeader>
          <CardContent><p className="text-sm text-muted-foreground">{entry.notes}</p></CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><History className="size-4" /> Lifecycle</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Timeline label="Posted" date={entry.posted_at || entry.created_at} description="Production stock received through Inventory." />
          {entry.status === 'reversed' && (
            <Timeline label="Reversed" date={entry.reversed_at} description={`${entry.reversed_by || 'User'}${entry.reverse_reason ? ` — ${entry.reverse_reason}` : ''}`} danger />
          )}
        </CardContent>
      </Card>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
        <div className="flex items-center gap-1.5 font-semibold"><ShieldAlert className="size-3.5" /> Reversal safety</div>
        <p className="mt-1">A production receipt can only be reversed while the produced stock remains untouched by later inventory movements. Sold, adjusted or otherwise moved stock blocks reversal.</p>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reverse production entry?</DialogTitle>
            <DialogDescription>Inventory will restore the pre-production average cost only if no later stock movement exists for this product.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Reason</label>
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} placeholder="Reason for reversal" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={reverse} disabled={processing} className="gap-1.5"><RotateCcw className="size-4" /> {processing ? 'Reversing…' : 'Reverse entry'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Value({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return <Card size="sm"><CardContent className="p-4"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div><div className={cn('mt-1 text-sm font-bold', mono && 'font-mono text-xs')}>{value}</div></CardContent></Card>
}

function CostRow({ label, value }: { label: string; value: number }) {
  return <div className="flex items-center justify-between py-2.5 text-sm"><span className="text-muted-foreground">{label}</span><span className="tabular-nums">{formatCurrency(value)}</span></div>
}

function Timeline({ label, date, description, danger }: { label: string; date?: string | null; description: string; danger?: boolean }) {
  return (
    <div className="flex gap-3">
      <div className={cn('mt-1 size-2 shrink-0 rounded-full', danger ? 'bg-red-500' : 'bg-emerald-500')} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      <div className="shrink-0 text-xs text-muted-foreground">{date ? formatDate(date.slice(0, 10)) : '—'}</div>
    </div>
  )
}
