import { useMemo, useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { ArrowLeft, ArrowRight, ClipboardList, Package, Save } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface UnitOption {
  unit_key: string
  unit_id: string
  unit_name: string
  factor: number
  kind: string
  is_default: boolean
}

interface WarehouseProduct {
  id: number
  name: string
  sku: string
  stock_quantity: number
  status: string
  base_unit_name: string
  average_cost: number | null
  units: UnitOption[]
}

interface Movement {
  id: number
  type: string
  quantity: number
  reference: string
  packaging_name?: string | null
  packaging_quantity?: number | null
  unit?: string | null
  unit_name?: string | null
  date: string
  previous_balance?: number | null
  running_balance: number
  user?: string | null
  notes?: string | null
  product?: { name?: string } | null
}

const REASONS = [
  { value: 'physical_count', label: 'Physical count' },
  { value: 'damaged', label: 'Damaged stock' },
  { value: 'lost', label: 'Lost stock' },
  { value: 'found', label: 'Found stock' },
  { value: 'opening_correction', label: 'Opening correction' },
  { value: 'other', label: 'Other' },
]

function createRequestKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

export default function WarehouseAdjustments() {
  const { props } = usePage<any>()
  const products: WarehouseProduct[] = props.products ?? []
  const recent: Movement[] = props.recent ?? []
  const positiveAdjustmentValuation: string = props.positiveAdjustmentValuation ?? 'average'
  const [productId, setProductId] = useState('')
  const [reason, setReason] = useState('physical_count')
  const [direction, setDirection] = useState<'add' | 'remove'>('add')
  const [quantity, setQuantity] = useState('')
  const [unitKey, setUnitKey] = useState('base')
  const [unitCost, setUnitCost] = useState('')
  const [notes, setNotes] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(createRequestKey)
  const [processing, setProcessing] = useState(false)

  const product = useMemo(
    () => products.find((item) => String(item.id) === productId) ?? null,
    [products, productId],
  )
  const parsedQuantity = Number(quantity) || 0
  const selectedUnit = (product?.units ?? []).find((item) => item.unit_key === unitKey)
    ?? (product?.units ?? []).find((item) => item.unit_key === 'base')
    ?? null
  const stockQuantity = selectedUnit ? Math.round(parsedQuantity * selectedUnit.factor * 100) / 100 : 0
  const isLoss = ['damaged', 'lost'].includes(reason)
  const isPositiveAdd = direction === 'add' && !isLoss
  const resultingStock = product
    ? product.stock_quantity + (direction === 'remove' ? -stockQuantity : stockQuantity)
    : 0
  const valuationPreview = !product || !isPositiveAdd
    ? null
    : positiveAdjustmentValuation === 'enter_cost'
      ? (Number(unitCost) > 0 ? stockQuantity * Number(unitCost) : null)
      : positiveAdjustmentValuation === 'uncosted'
        ? 'pending'
        : (product.average_cost != null ? stockQuantity * product.average_cost : 'pending')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!product || parsedQuantity <= 0 || stockQuantity <= 0) return
    setProcessing(true)
    router.post('/warehouse/adjustments', {
      product_id: product.id,
      reason,
      direction,
      quantity: parsedQuantity,
      unit_key: unitKey,
      unit_cost: isPositiveAdd && positiveAdjustmentValuation === 'enter_cost' ? Number(unitCost) : undefined,
      notes,
      idempotency_key: idempotencyKey,
    }, {
      preserveScroll: true,
      onSuccess: () => {
        setProductId('')
        setQuantity('')
        setUnitKey('base')
        setUnitCost('')
        setNotes('')
        setIdempotencyKey(createRequestKey())
      },
      onFinish: () => setProcessing(false),
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Button variant="ghost" size="sm" className="-ml-2 gap-1.5" onClick={() => router.visit('/warehouse')}>
        <ArrowLeft className="size-3.5" /> Back to Warehouse
      </Button>

      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Package className="size-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Stock adjustments</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Every adjustment is recorded in the company inventory ledger.</p>
        </div>
      </div>

      <form onSubmit={submit}>
        <Card>
          <CardHeader><CardTitle className="text-sm">New adjustment</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Product">
              <select value={productId} onChange={(event) => { setProductId(event.target.value); setUnitKey('base') }} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring">
                <option value="">Select a product</option>
                {products.map((item) => (
                  <option key={item.id} value={item.id}>{item.name} · {item.sku}</option>
                ))}
              </select>
            </Field>

            <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Current stock</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">
                {product ? `${product.stock_quantity.toLocaleString()} ${product.base_unit_name}` : '—'}
              </div>
            </div>

            <Field label="Direction">
              <div className="flex gap-2">
                <button type="button" onClick={() => setDirection('add')} className={cn('h-10 flex-1 rounded-lg border text-sm font-medium', direction === 'add' ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-border text-muted-foreground')}>Add stock</button>
                <button type="button" onClick={() => setDirection('remove')} className={cn('h-10 flex-1 rounded-lg border text-sm font-medium', direction === 'remove' ? 'border-red-500 bg-red-500 text-white' : 'border-border text-muted-foreground')}>Remove stock</button>
              </div>
            </Field>

            <Field label="Reason">
              <select value={reason} onChange={(event) => { setReason(event.target.value); if (['damaged', 'lost'].includes(event.target.value)) setDirection('remove') }} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring">
                {REASONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </Field>

            <Field label="Quantity">
              <div className="flex gap-2">
                <input type="number" min="0.0001" step="0.0001" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring" placeholder="0" />
                <select value={unitKey} onChange={(event) => setUnitKey(event.target.value)} className="h-10 max-w-[180px] rounded-lg border border-input bg-background px-2 text-sm outline-none focus:border-ring">
                  {(product?.units ?? []).map((unit) => (
                    <option key={unit.unit_key} value={unit.unit_key}>{unit.unit_name}{unit.kind === 'stock' ? ' (stock)' : ''}</option>
                  ))}
                </select>
              </div>
              {product && selectedUnit && parsedQuantity > 0 && (
                <span className="mt-1 block text-xs text-muted-foreground">
                  {parsedQuantity.toLocaleString()} {selectedUnit.unit_name} = <strong>{stockQuantity.toLocaleString()} {product.base_unit_name}</strong>
                  {selectedUnit.factor !== 1 && ` (1 ${selectedUnit.unit_name} = ${selectedUnit.factor.toLocaleString()} ${product.base_unit_name})`}
                </span>
              )}
            </Field>

            {isPositiveAdd && positiveAdjustmentValuation === 'enter_cost' && (
              <Field label="Acquisition cost per stock unit">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">Rs.</span>
                  <input type="number" min="0.000001" step="0.000001" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-ring" placeholder="Required" />
                </div>
                <span className="mt-1 block text-xs text-muted-foreground">This cost is blended into weighted-average inventory valuation.</span>
              </Field>
            )}

            <Field label="Notes (optional)">
              <input value={notes} onChange={(event) => setNotes(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring" placeholder="Reference or explanation" />
            </Field>

            {isPositiveAdd && (
              <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground sm:col-span-2">
                <span className="font-medium text-foreground">Valuation: </span>
                {positiveAdjustmentValuation === 'uncosted'
                  ? 'Added quantity will be uncosted until a cost is established.'
                  : valuationPreview === 'pending'
                    ? 'No reliable average cost exists; added quantity will be uncosted.'
                    : valuationPreview == null
                      ? 'Enter a cost to value this positive adjustment.'
                      : `Added stock value at ${formatCurrency(Number(valuationPreview))}.`}
              </div>
            )}

            <div className="rounded-lg bg-muted/50 px-3 py-2.5 sm:col-span-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Resulting stock</span>
                <span className={cn('font-bold tabular-nums', resultingStock < 0 ? 'text-red-600' : 'text-foreground')}>
                  {product ? `${resultingStock.toLocaleString()} ${product.base_unit_name}` : '—'}
                </span>
              </div>
              {resultingStock < 0 && <p className="mt-1 text-xs text-red-600">This adjustment would result in negative stock. Check the company stock policy before saving.</p>}
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="outline" type="button" onClick={() => router.visit('/warehouse')}>Cancel</Button>
              <Button type="submit" disabled={!product || parsedQuantity <= 0 || stockQuantity <= 0 || (isPositiveAdd && positiveAdjustmentValuation === 'enter_cost' && Number(unitCost) <= 0) || processing} className="gap-1.5">
                <Save className="size-4" /> {processing ? 'Saving…' : 'Save adjustment'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm"><ClipboardList className="size-4" /> Recent adjustments</CardTitle>
          <Link href="/warehouse/reports" className="text-xs text-primary hover:underline">Open inventory history <ArrowRight className="inline size-3" /></Link>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No stock adjustments yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-2 py-2">Product</th>
                    <th className="px-2 py-2 text-right">Change</th>
                    <th className="px-2 py-2 text-right">Before</th>
                    <th className="px-2 py-2 text-right">After</th>
                    <th className="px-2 py-2">Reason / reference</th>
                    <th className="px-2 py-2">User</th>
                    <th className="px-2 py-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((movement) => (
                    <tr key={movement.id} className="border-b border-border/60 text-sm last:border-0">
                      <td className="px-2 py-2.5">{movement.product?.name ?? '—'}</td>
                      <td className={cn('px-2 py-2.5 text-right font-medium tabular-nums', Number(movement.quantity) < 0 ? 'text-red-600' : 'text-emerald-600')}>
                        {Number(movement.quantity) > 0 ? '+' : ''}{Number(movement.quantity).toLocaleString()} {movement.unit_name ?? movement.unit}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-muted-foreground">{movement.previous_balance == null ? '—' : `${Number(movement.previous_balance).toLocaleString()} ${movement.unit_name ?? movement.unit ?? ''}`}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{Number(movement.running_balance).toLocaleString()} {movement.unit_name ?? movement.unit ?? ''}</td>
                      <td className="px-2 py-2.5">
                        <div className="flex flex-col gap-0.5">
                          <Badge variant="outline" className="w-fit text-[10px]">{movement.type}</Badge>
                          <span className="text-[11px] text-muted-foreground">{movement.notes || movement.reference}</span>
                          {movement.packaging_name && movement.packaging_quantity != null && (
                            <span className="text-[10px] text-muted-foreground">
                              Entered: {Number(movement.packaging_quantity).toLocaleString()} {movement.packaging_name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-xs text-muted-foreground">{movement.user || '—'}</td>
                      <td className="px-2 py-2.5 text-xs text-muted-foreground">{formatDate(movement.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium">{label}</span>{children}</label>
}
