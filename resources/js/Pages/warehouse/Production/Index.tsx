import { useMemo, useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { ArrowLeft, ChevronRight, Factory, Plus, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
  stock_unit_name?: string | null
  total_cost: number
  unit_cost: number
  status: string
  created_by?: string | null
}

export default function ProductionIndex() {
  const { props } = usePage<any>()
  const entries: Entry[] = props.entries ?? []
  const meta = props.meta ?? {}
  const filters = props.filters ?? {}
  const products = props.products ?? []
  const canCreate = usePermission('warehouse', 'production.create')
  const [search, setSearch] = useState(filters.search ?? '')
  const [status, setStatus] = useState(filters.status ?? '')
  const [productId, setProductId] = useState(filters.product_id ? String(filters.product_id) : '')
  const [dateFrom, setDateFrom] = useState(filters.date_from ?? '')
  const [dateTo, setDateTo] = useState(filters.date_to ?? '')

  const applyFilters = (event?: React.FormEvent) => {
    event?.preventDefault()
    router.get('/warehouse/production', {
      search: search || undefined,
      status: status || undefined,
      product_id: productId || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }, { preserveState: true, preserveScroll: true })
  }

  const activeCount = useMemo(() => entries.filter((entry) => entry.status === 'posted').length, [entries])

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Button variant="ghost" size="sm" className="-ml-2 gap-1.5" onClick={() => router.visit('/warehouse')}>
        <ArrowLeft className="size-3.5" /> Back to Warehouse
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Factory className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Production</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Finished-stock production entries and cost history.</p>
          </div>
        </div>
        {canCreate && (
          <Button onClick={() => router.visit('/warehouse/production/create')} className="gap-1.5">
            <Plus className="size-4" /> New production entry
          </Button>
        )}
      </div>

      <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-3">
        <div className="relative min-w-[190px] flex-1">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Entry number or product..." className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs outline-none focus:border-ring" />
        </div>
        <select value={productId} onChange={(event) => setProductId(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring">
          <option value="">All products</option>
          {products.map((product: any) => <option key={product.id} value={product.id}>{product.name}</option>)}
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring">
          <option value="">All statuses</option>
          <option value="posted">Posted</option>
          <option value="reversed">Reversed</option>
        </select>
        <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring" />
        <span className="text-xs text-muted-foreground">to</span>
        <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring" />
        <Button size="sm" type="submit">Apply</Button>
      </form>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{meta.total ?? entries.length} entries</span>
        <span>·</span>
        <span>{activeCount} active on this page</span>
      </div>

      {entries.length === 0 ? (
        <Card><CardContent className="py-14 text-center text-sm text-muted-foreground">No production entries match the selected filters.</CardContent></Card>
      ) : (
        <>
          <div className="hidden rounded-xl border border-border overflow-hidden md:block">
            <table className="w-full">
              <thead><tr className="border-b border-border bg-muted/30 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Entry</th><th className="px-4 py-3">Product</th><th className="px-4 py-3 text-right">Quantity</th><th className="px-4 py-3 text-right">Unit cost</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th><th className="w-8" />
              </tr></thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-border/60 text-sm last:border-0 hover:bg-muted/30 cursor-pointer" onClick={() => router.visit(`/warehouse/production/${entry.id}`)}>
                    <td className="px-4 py-3 font-mono text-xs">{entry.entry_number}</td>
                    <td className="px-4 py-3"><div className="font-medium">{entry.product?.name}</div><div className="text-[10px] text-muted-foreground">{entry.product?.sku}</div></td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <div>{entry.quantity.toLocaleString()} {entry.stock_unit_name}</div>
                      {entry.entered_quantity != null && entry.conversion_factor !== 1 && (
                        <div className="text-[10px] text-muted-foreground">{entry.entered_quantity.toLocaleString()} {entry.entered_unit_name}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(entry.unit_cost)}</td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">{formatCurrency(entry.total_cost)}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className={cn('text-[10px]', entry.status === 'reversed' ? 'border-red-200 text-red-600' : 'border-emerald-200 text-emerald-600')}>{entry.status}</Badge></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(entry.production_date)}</td>
                    <td className="px-2 py-3"><ChevronRight className="size-4 text-muted-foreground/40" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {entries.map((entry) => (
              <Link key={entry.id} href={`/warehouse/production/${entry.id}`} className="block">
                <Card size="sm" className="hover:bg-muted/20">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-muted-foreground">{entry.entry_number}</div>
                        <div className="mt-0.5 truncate text-sm font-semibold">{entry.product?.name}</div>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-[10px]">{entry.status}</Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div><div className="text-[10px] text-muted-foreground">Qty</div><div className="font-medium tabular-nums">{entry.quantity.toLocaleString()} {entry.stock_unit_name}</div></div>
                      <div><div className="text-[10px] text-muted-foreground">Unit</div><div className="font-medium tabular-nums">{formatCurrency(entry.unit_cost)}</div></div>
                      <div><div className="text-[10px] text-muted-foreground">Total</div><div className="font-medium tabular-nums">{formatCurrency(entry.total_cost)}</div></div>
                    </div>
                    <div className="mt-2 text-[10px] text-muted-foreground">{formatDate(entry.production_date)}</div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
