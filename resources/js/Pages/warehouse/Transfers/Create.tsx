import { useMemo, useState } from 'react'
import { Head, Link, useForm } from '@inertiajs/react'
import { ArrowLeft, Plus, Send, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface ProductOption {
  id: number
  name: string
  sku: string
  stock_quantity: number
  base_unit_name: string
  average_cost: number | null
  units: Array<{ unit_key: string; unit_name: string; factor: number }>
}

interface CreateTransferProps {
  company: { id: number; name: string; code: string }
  destinations: Array<{ id: number; name: string; code: string }>
  products: ProductOption[]
}

interface Row {
  source_product_id: number | ''
  quantity: number | string
  unit_key: string
  transfer_unit_cost: number | string
}

export default function CreateTransferPage(props: CreateTransferProps) {
  const form = useForm<{
    destination_company_id: string
    notes: string
    items: Row[]
  }>({
    destination_company_id: '',
    notes: '',
    items: [{ source_product_id: '', quantity: 1, unit_key: 'base', transfer_unit_cost: '' }],
  })

  const [search, setSearch] = useState('')

  const productFor = (id: number | '') => props.products.find((product) => product.id === Number(id))

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (query === '') return props.products

    return props.products.filter((product) =>
      `${product.name} ${product.sku}`.toLowerCase().includes(query),
    )
  }, [props.products, search])

  const updateRow = (index: number, values: Partial<Row>) => {
    form.setData('items', form.data.items.map((row, rowIndex) => rowIndex === index ? { ...row, ...values } : row))
  }

  const chooseProduct = (index: number, id: string) => {
    const product = productFor(id === '' ? '' : Number(id))
    updateRow(index, {
      source_product_id: id === '' ? '' : Number(id),
      unit_key: 'base',
      transfer_unit_cost: product?.average_cost ?? '',
    })
  }

  const lines = form.data.items.map((row) => {
    const product = productFor(row.source_product_id)
    const unit = product?.units.find((option) => option.unit_key === row.unit_key)
    const quantity = Number(row.quantity || 0) * (unit?.factor ?? 1)
    const cost = Number(row.transfer_unit_cost || 0)

    return { quantity, value: quantity * cost, product, unit }
  })

  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0)
  const totalValue = lines.reduce((sum, line) => sum + line.value, 0)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/transfers')
  }

  return (
    <>
      <Head title="Send stock" />
      <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6 lg:p-8">
        <Link href="/transfers" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Back to transfers
        </Link>

        <div>
          <h1 className="text-xl font-semibold tracking-tight">Send stock</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Stock leaves {props.company.name} immediately and is added to the receiving company's inventory.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Card>
            <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <Field label="Send to" error={form.errors.destination_company_id}>
                <select
                  required
                  value={form.data.destination_company_id}
                  onChange={(event) => form.setData('destination_company_id', event.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                >
                  <option value="">Choose a company</option>
                  {props.destinations.map((destination) => (
                    <option key={destination.id} value={destination.id}>{destination.name} ({destination.code})</option>
                  ))}
                </select>
              </Field>

              <Field label="Note (optional)" error={form.errors.notes}>
                <input
                  value={form.data.notes}
                  onChange={(event) => form.setData('notes', event.target.value)}
                  placeholder="Reference for the receiver"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Products</h2>
                <div className="flex items-center gap-2">
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products…"
                    className="h-8 w-44 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-ring"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={() => form.setData('items', [...form.data.items, { source_product_id: '', quantity: 1, unit_key: 'base', transfer_unit_cost: '' }])}
                  >
                    <Plus className="size-3.5" /> Add line
                  </Button>
                </div>
              </div>

              {form.data.items.map((row, index) => {
                const product = productFor(row.source_product_id)
                const line = lines[index]

                return (
                  <div key={index} className="rounded-lg border border-border p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_90px_110px_110px_auto] sm:items-end">
                      <Field label="Product">
                        <select
                          value={row.source_product_id}
                          onChange={(event) => chooseProduct(index, event.target.value)}
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                        >
                          <option value="">Choose product</option>
                          {filteredProducts.map((option) => (
                            <option key={option.id} value={option.id} disabled={option.stock_quantity <= 0}>
                              {option.name} · {option.sku} · {option.stock_quantity} {option.base_unit_name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Quantity">
                        <input
                          type="number"
                          min="0.0001"
                          step="any"
                          value={row.quantity}
                          onChange={(event) => updateRow(index, { quantity: event.target.value })}
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                        />
                      </Field>
                      <Field label="Unit">
                        <select
                          value={row.unit_key}
                          onChange={(event) => updateRow(index, { unit_key: event.target.value })}
                          disabled={!product}
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm disabled:opacity-50"
                        >
                          {(product?.units ?? [{ unit_key: 'base', unit_name: 'Stock unit' }]).map((unit) => (
                            <option key={unit.unit_key} value={unit.unit_key}>{unit.unit_name}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Unit cost">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.transfer_unit_cost}
                          onChange={(event) => updateRow(index, { transfer_unit_cost: event.target.value })}
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                        />
                      </Field>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={form.data.items.length === 1}
                        onClick={() => form.setData('items', form.data.items.filter((_, rowIndex) => rowIndex !== index))}
                        aria-label="Remove line"
                      >
                        <Trash2 className="size-4 text-red-600" />
                      </Button>
                    </div>

                    <p className={cn(
                      'mt-1.5 text-[11px]',
                      product && line.quantity > product.stock_quantity ? 'text-red-600' : 'text-muted-foreground',
                    )}>
                      {product
                        ? `${line.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${product.base_unit_name} in stock units · ${line.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 })} × ${Number(row.transfer_unit_cost || 0).toLocaleString()} = ${line.value.toLocaleString()}`
                        : 'Choose a product to see the stock-unit quantity and value.'}
                      {product && line.quantity > product.stock_quantity && ' · exceeds available stock'}
                    </p>
                  </div>
                )
              })}

              {form.errors.items && <p className="text-xs text-red-500">{form.errors.items}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Total</span>
                <span className="font-medium tabular-nums">
                  {totalQuantity.toLocaleString()} units · {totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => history.back()}>Cancel</Button>
            <Button type="submit" disabled={form.processing} className="gap-2">
              <Send className="size-4" /> {form.processing ? 'Sending…' : 'Send stock'}
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
