import { useMemo, useState } from 'react'
import { router, useForm, usePage } from '@inertiajs/react'
import { ArrowLeft, Factory, Save } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ProductOption {
  id: number
  name: string
  sku: string
  stock_quantity: number
  base_unit_name: string
  units: UnitOption[]
}

interface UnitOption {
  unit_key: string
  unit_id: string
  unit_name: string
  factor: number
  kind: string
  is_default: boolean
}

function createRequestKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

export default function ProductionCreate() {
  const { props } = usePage<any>()
  const products: ProductOption[] = props.products ?? []
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState(createRequestKey)

  const form = useForm({
    product_id: props.selected_product_id ? String(props.selected_product_id) : '',
    quantity: '',
    unit_key: 'base',
    base_cost: '',
    packaging_cost: '',
    labour_cost: '',
    other_cost: '',
    production_date: new Date().toISOString().slice(0, 10),
    notes: '',
    idempotency_key: idempotencyKey,
  })

  const product = useMemo(
    () => products.find((item) => String(item.id) === String(form.data.product_id)) ?? null,
    [products, form.data.product_id],
  )
  const quantity = Number(form.data.quantity) || 0
  const selectedUnit = (product?.units ?? []).find((item) => item.unit_key === form.data.unit_key)
    ?? (product?.units ?? []).find((item) => item.unit_key === 'base')
    ?? null
  const stockQuantity = selectedUnit ? Math.round(quantity * selectedUnit.factor * 100) / 100 : 0
  const total = [form.data.base_cost, form.data.packaging_cost, form.data.labour_cost, form.data.other_cost]
    .reduce((sum, value) => sum + (Number(value) || 0), 0)
  const unitCost = stockQuantity > 0 ? total / stockQuantity : 0
  const enteredUnitCost = quantity > 0 ? total / quantity : 0

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault()
    setConfirmOpen(true)
  }

  const post = () => {
    form.transform((data) => ({ ...data, idempotency_key: idempotencyKey }))
    form.post('/warehouse/production', {
      preserveScroll: true,
      onFinish: () => setConfirmOpen(false),
      onError: () => setIdempotencyKey(createRequestKey()),
    })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Button variant="ghost" size="sm" className="-ml-2 gap-1.5" onClick={() => router.visit('/warehouse/production')}>
        <ArrowLeft className="size-3.5" /> Back to Production
      </Button>

      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Factory className="size-5" /></div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">New production entry</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Record finished stock and its production cost. Inventory will value the receipt.</p>
        </div>
      </div>

      <form onSubmit={submit}>
        <Card>
          <CardHeader><CardTitle className="text-sm">Production details</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Finished product" error={form.errors.product_id}>
              <select value={form.data.product_id} onChange={(event) => { form.setData('product_id', event.target.value); form.setData('unit_key', 'base') }} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring">
                <option value="">Select a product</option>
                {products.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.sku}</option>)}
              </select>
            </Field>
            <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Current stock</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{product ? `${product.stock_quantity.toLocaleString()} ${product.base_unit_name}` : '—'}</div>
            </div>
            <Field label="Production quantity" error={form.errors.quantity}>
              <div className="flex gap-2">
                <input type="number" min="0.0001" step="0.0001" value={form.data.quantity} onChange={(event) => form.setData('quantity', event.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring" placeholder="0" />
                <select value={form.data.unit_key} onChange={(event) => form.setData('unit_key', event.target.value)} className="h-10 max-w-[180px] rounded-lg border border-input bg-background px-2 text-sm outline-none focus:border-ring">
                  {(product?.units ?? []).map((unit) => (
                    <option key={unit.unit_key} value={unit.unit_key}>{unit.unit_name}{unit.kind === 'stock' ? ' (stock)' : ''}</option>
                  ))}
                </select>
              </div>
              {form.errors.unit_key && <span className="mt-1 block text-xs text-red-500">{form.errors.unit_key}</span>}
              {product && selectedUnit && quantity > 0 && (
                <span className="mt-1 block text-xs text-muted-foreground">
                  {quantity.toLocaleString()} {selectedUnit.unit_name} = <strong>{stockQuantity.toLocaleString()} {product.base_unit_name}</strong>
                  {selectedUnit.factor !== 1 && ` (1 ${selectedUnit.unit_name} = ${selectedUnit.factor.toLocaleString()} ${product.base_unit_name})`}
                </span>
              )}
            </Field>
            <Field label="Production date" error={form.errors.production_date}>
              <input type="date" value={form.data.production_date} onChange={(event) => form.setData('production_date', event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring" />
            </Field>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardHeader><CardTitle className="text-sm">Cost breakdown</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CostField label="Base production cost" value={form.data.base_cost} error={form.errors.base_cost} onChange={(value) => form.setData('base_cost', value)} />
            <CostField label="Packaging cost" value={form.data.packaging_cost} error={form.errors.packaging_cost} onChange={(value) => form.setData('packaging_cost', value)} />
            <CostField label="Labour cost" value={form.data.labour_cost} error={form.errors.labour_cost} onChange={(value) => form.setData('labour_cost', value)} />
            <CostField label="Other cost" value={form.data.other_cost} error={form.errors.other_cost} onChange={(value) => form.setData('other_cost', value)} />
            <div className="sm:col-span-2">
              <Field label="Notes (optional)" error={form.errors.notes}>
                <textarea value={form.data.notes} onChange={(event) => form.setData('notes', event.target.value)} rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring" />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3 sm:col-span-2">
              <div><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Total production cost</div><div className="mt-0.5 text-lg font-bold tabular-nums">{formatCurrency(total)}</div></div>
              <div><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Cost per stock unit</div><div className="mt-0.5 text-lg font-bold tabular-nums">{stockQuantity > 0 ? `${formatCurrency(unitCost)} / ${product?.base_unit_name}` : '—'}</div></div>
              {selectedUnit && selectedUnit.factor !== 1 && (
                <div className="col-span-2 text-xs text-muted-foreground">Cost per entered {selectedUnit.unit_name}: {quantity > 0 ? formatCurrency(enteredUnitCost) : '—'}</div>
              )}
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => router.visit('/warehouse/production')}>Cancel</Button>
              <Button type="submit" disabled={!product || quantity <= 0 || stockQuantity <= 0 || form.processing} className="gap-1.5"><Save className="size-4" /> Review & post</Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Post production entry?</DialogTitle>
            <DialogDescription>The finished quantity will be added to inventory at the calculated cost.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <Row label="Product" value={product?.name ?? '—'} />
            <Row label="Quantity" value={`${quantity.toLocaleString()} ${selectedUnit?.unit_name ?? ''}`} />
            <Row label="Stock quantity" value={`${stockQuantity.toLocaleString()} ${product?.base_unit_name ?? ''}`} />
            <Row label="Total cost" value={formatCurrency(total)} />
            <Row label="Cost per stock unit" value={stockQuantity > 0 ? `${formatCurrency(unitCost)} / ${product?.base_unit_name}` : '—'} />
            <Row label="Status" value={<Badge variant="outline" className="text-[10px]">Posted</Badge>} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button onClick={post} disabled={form.processing} className="gap-1.5"><Save className="size-4" /> {form.processing ? 'Posting…' : 'Post production'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-500">{error}</span>}</label>
}

function CostField({ label, value, error, onChange }: { label: string; value: string; error?: string; onChange: (value: string) => void }) {
  return <Field label={label} error={error}><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">Rs.</span><input type="number" min="0" step="0.01" value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-ring" placeholder="0" /></div></Field>
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">{label}</span><span className="font-medium text-right">{value}</span></div>
}
