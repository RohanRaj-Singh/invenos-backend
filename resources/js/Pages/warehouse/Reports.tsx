import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { ArrowLeft, BarChart3, Filter, Package } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ProductRow {
  id: number
  name: string
  sku: string
  category?: string | null
  stock_quantity: number
  low_stock_threshold: number
  status: string
  sold: number
  purchased: number
  returns: number
  value: number
}

interface Report {
  summary?: {
    total_products: number
    total_stock: number
    total_value: number
    low_stock: number
    out_of_stock: number
    negative_stock: number
  }
  attention?: { low_stock?: any[]; out_of_stock?: any[]; negative?: any[] }
  movement?: {
    opening_stock: number
    purchased: number
    sold: number
    sale_returns: number
    purchase_returns: number
    adjustments: number
    closing_stock: number
    net: number
  }
  valuation?: { method: string; total_value: number; rows?: any[] }
  products?: ProductRow[]
  period?: { from: string; to: string }
}

export default function WarehouseReports() {
  const { props } = usePage<any>()
  const report: Report = props.report ?? {}
  const filters = props.filters ?? {}
  const [dateFrom, setDateFrom] = useState(filters.date_from ?? '')
  const [dateTo, setDateTo] = useState(filters.date_to ?? '')
  const [search, setSearch] = useState(filters.search ?? '')

  const applyFilters = (event?: React.FormEvent) => {
    event?.preventDefault()
    router.get('/warehouse/reports', {
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      search: search || undefined,
    }, { preserveState: true, preserveScroll: true })
  }

  const summary = report.summary ?? {
    total_products: 0, total_stock: 0, total_value: 0, low_stock: 0, out_of_stock: 0, negative_stock: 0,
  }
  const movement = report.movement
  const products = report.products ?? []

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Button variant="ghost" size="sm" className="-ml-2 gap-1.5" onClick={() => router.visit('/warehouse')}>
        <ArrowLeft className="size-3.5" /> Back to Warehouse
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BarChart3 className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Warehouse reports</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Company-scoped stock, movement and valuation read models.</p>
          </div>
        </div>
        {report.period && <Badge variant="outline" className="text-[10px]">{report.period.from} → {report.period.to}</Badge>}
      </div>

      <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Filter className="size-3.5" /> Filters</div>
        <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-ring" />
        <span className="text-xs text-muted-foreground">to</span>
        <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-ring" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Product or SKU" className="h-9 min-w-[160px] rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-ring" />
        <Button size="sm" type="submit">Apply</Button>
      </form>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Products" value={summary.total_products.toLocaleString()} />
        <Metric label="Stock units" value={summary.total_stock.toLocaleString()} />
        <Metric label="Low / out" value={`${summary.low_stock} / ${summary.out_of_stock}`} tone="amber" />
        <Metric label="Inventory value" value={formatCurrency(summary.total_value)} />
      </div>

      {movement && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Period movement</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 lg:grid-cols-7">
            <Movement label="Opening" value={movement.opening_stock} />
            <Movement label="Purchased" value={movement.purchased} positive />
            <Movement label="Sold" value={movement.sold} negative />
            <Movement label="Sale returns" value={movement.sale_returns} positive />
            <Movement label="Purchase returns" value={movement.purchase_returns} negative />
            <Movement label="Adjustments" value={movement.adjustments} />
            <Movement label="Closing" value={movement.closing_stock} strong />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm"><Package className="size-4" /> Stock report</CardTitle>
          <span className="text-[11px] text-muted-foreground">{products.length} products</span>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No stock rows match the selected filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-2 py-2">Product</th>
                    <th className="px-2 py-2">SKU</th>
                    <th className="px-2 py-2 text-right">Stock</th>
                    <th className="px-2 py-2 text-right">Sold</th>
                    <th className="px-2 py-2 text-right">Purchased</th>
                    <th className="px-2 py-2 text-right">Value</th>
                    <th className="px-2 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-b border-border/60 text-sm last:border-0">
                      <td className="px-2 py-2.5 font-medium">{product.name}</td>
                      <td className="px-2 py-2.5 font-mono text-xs text-muted-foreground">{product.sku}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{product.stock_quantity.toLocaleString()}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-muted-foreground">{product.sold.toLocaleString()}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-muted-foreground">{product.purchased.toLocaleString()}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{formatCurrency(product.value)}</td>
                      <td className="px-2 py-2.5"><Badge variant="outline" className="text-[10px]">{product.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm">Low stock</CardTitle></CardHeader>
          <CardContent>
            {(report.attention?.low_stock ?? []).length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No low-stock products.</p> : (
              <div className="divide-y divide-border">
                {(report.attention?.low_stock ?? []).map((product: any) => (
                  <div key={product.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="truncate">{product.name}</span>
                    <span className="shrink-0 font-medium text-amber-600">{product.stock_quantity} left</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Valuation</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Total value</div>
                <div className="text-2xl font-bold tabular-nums">{formatCurrency(report.valuation?.total_value ?? summary.total_value)}</div>
              </div>
              <span className="max-w-[55%] text-right text-[10px] text-muted-foreground">{report.valuation?.method}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: 'amber' }) {
  return (
    <Card size="sm"><CardContent className="p-4"><div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div><div className={cn('mt-1 text-xl font-bold tabular-nums', tone === 'amber' && 'text-amber-600')}>{value}</div></CardContent></Card>
  )
}

function Movement({ label, value, positive, negative, strong }: { label: string; value: number; positive?: boolean; negative?: boolean; strong?: boolean }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn('mt-0.5 tabular-nums', strong ? 'font-bold' : 'font-medium', positive && 'text-emerald-600', negative && 'text-red-600')}>{value.toLocaleString()}</div>
    </div>
  )
}
