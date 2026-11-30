import { router, usePage } from '@inertiajs/react'
import { Package, ShoppingBag, ClipboardList, Plus, PackageSearch } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MetricStrip, type Metric } from '@/features/dashboard/MetricStrip'
import { Section, SectionLink } from '@/features/dashboard/Section'
import { DataTable, type Column } from '@/features/dashboard/DataTable'
import { ActionRequired } from '@/features/dashboard/ActionRequired'
import { RevenueTrendChart } from '@/features/dashboard/RevenueTrendChart'
import { CategoryBarChart } from '@/features/dashboard/CategoryBarChart'
import { DateRangeControl, type DashboardPeriod } from '@/features/dashboard/DateRangeControl'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Summary {
  total_products: number
  total_stock: number
  low_stock: number
  out_of_stock: number
  negative_stock: number
  total_value: number
}

interface Movement {
  id: number
  type: string
  quantity: number
  date: string
  product?: { name?: string } | null
}

interface Purchase {
  id: number
  invoice_ref: string
  supplier_name: string
  date: string
  total_amount: number
  status: string
}

interface LowStockRow {
  id: number
  name: string
  sku: string
  stock_quantity: number
  base_unit_name?: string | null
}

interface WarehouseProps {
  period: DashboardPeriod
  businessType?: string
  summary: Summary
  by_category: { label: string; value: number }[]
  movementTrend: { date: string; in: number; out: number }[]
  low_stock: LowStockRow[]
  recent_movements: Movement[]
  recent_adjustments: Movement[]
  recent_purchases: Purchase[]
  production_summary: { entries_this_month: number; cost_this_month: number }
  transfer_summary: { sent: number; incoming: number } | null
  can_transfer: boolean
  can_adjust: boolean
  can_purchase: boolean
  can_produce: boolean
  can_view_financial: boolean
  showMovementChart: boolean
  showCategoryChart: boolean
}

export default function WarehouseDashboard() {
  const { props } = usePage() as unknown as { props: WarehouseProps }
  const {
    period, summary, by_category, movementTrend, low_stock, recent_movements,
    recent_adjustments, recent_purchases, can_view_financial, showMovementChart,
    showCategoryChart, can_purchase, can_adjust, can_produce, transfer_summary,
  } = props

  const periodLabel = period.from === period.to
    ? formatDate(period.from)
    : `${formatDate(period.from)} – ${formatDate(period.to)}`

  const kpis: Metric[] = [
    { label: 'Products', value: (summary?.total_products ?? 0).toLocaleString() },
    { label: 'Stock units', value: (summary?.total_stock ?? 0).toLocaleString() },
    {
      label: 'Low stock',
      value: (summary?.low_stock ?? 0).toLocaleString(),
      tone: (summary?.low_stock ?? 0) > 0 ? 'warning' : 'default',
    },
    {
      label: 'Out of stock',
      value: (summary?.out_of_stock ?? 0).toLocaleString(),
      tone: (summary?.out_of_stock ?? 0) > 0 ? 'negative' : 'default',
    },
  ]

  if (can_view_financial) {
    kpis.push({
      label: 'Stock value',
      value: formatCurrency(summary?.total_value ?? 0),
      hint: 'At cost',
    })
  }

  const lowStockColumns: Column<LowStockRow>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="min-w-0">
          <div className="max-w-[170px] truncate text-xs font-medium text-foreground">{row.name}</div>
          <div className="font-mono text-[10px] text-muted-foreground">{row.sku}</div>
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'In stock',
      numeric: true,
      render: (row) => (
        <span className={cn('text-xs font-medium', row.stock_quantity <= 0 ? 'text-red-600' : 'text-amber-600')}>
          {row.stock_quantity} {row.base_unit_name || 'units'}
        </span>
      ),
    },
  ]

  const purchaseColumns: Column<Purchase>[] = [
    {
      key: 'supplier',
      header: 'Supplier',
      render: (row) => (
        <span className="block max-w-[150px] truncate text-xs font-medium text-foreground">{row.supplier_name}</span>
      ),
    },
    {
      key: 'ref',
      header: 'Reference',
      hideOnMobile: true,
      render: (row) => <span className="font-mono text-xs text-muted-foreground">{row.invoice_ref}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      hideOnMobile: true,
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.date)}</span>,
    },
    {
      key: 'total',
      header: 'Amount',
      numeric: true,
      render: (row) => <span className="text-xs font-medium text-foreground">{formatCurrency(row.total_amount)}</span>,
    },
  ]

  const movements = [...recent_movements, ...recent_adjustments]
  const movementColumns: Column<Movement>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <span className="block max-w-[160px] truncate text-xs text-foreground">{row.product?.name ?? '—'}</span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      hideOnMobile: true,
      render: (row) => <Badge variant="outline" className="text-[10px]">{row.type}</Badge>,
    },
    {
      key: 'qty',
      header: 'Qty',
      numeric: true,
      render: (row) => (
        <span className={cn('text-xs font-medium', Number(row.quantity) < 0 ? 'text-red-600' : 'text-emerald-600')}>
          {Number(row.quantity) > 0 ? '+' : ''}{Number(row.quantity).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      hideOnMobile: true,
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.date)}</span>,
    },
  ]

  const actionItems = [
    low_stock.length > 0
      ? { label: 'Products at or below minimum stock', href: '/inventory', count: low_stock.length, tone: 'warning' as const }
      : null,
    (summary?.out_of_stock ?? 0) > 0
      ? { label: 'Products completely out of stock', href: '/inventory', count: summary.out_of_stock, tone: 'negative' as const }
      : null,
    (summary?.negative_stock ?? 0) > 0
      ? { label: 'Products with negative stock', href: '/warehouse/adjustments', count: summary.negative_stock, tone: 'negative' as const }
      : null,
    transfer_summary && Number(transfer_summary.incoming ?? 0) > 0
      ? { label: 'Incoming transfers to confirm', href: '/transfers', count: Number(transfer_summary.incoming), tone: 'warning' as const }
      : null,
  ].filter(Boolean) as { label: string; href: string; count: number; tone?: 'warning' | 'negative' }[]

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">Warehouse</h1>
            <Badge variant="secondary" className="shrink-0 text-[10px]">Warehouse</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{periodLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {can_adjust && (
            <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => router.visit('/warehouse/adjustments')}>
              <Package className="size-3.5" /> Adjust stock
            </Button>
          )}
          {can_purchase && (
            <Button size="sm" className="h-8 gap-1.5" onClick={() => router.visit('/purchases/new')}>
              <Plus className="size-3.5" /> New purchase
            </Button>
          )}
          {can_produce && (
            <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => router.visit('/warehouse/production')}>
              <PackageSearch className="size-3.5" /> Production
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-1.5">
        <DateRangeControl period={period} url="/warehouse" />
        <SectionLink href="/warehouse/reports">Inventory history</SectionLink>
      </div>

      <MetricStrip metrics={kpis} />

      <ActionRequired items={actionItems} />

      {(showMovementChart || showCategoryChart) && (
        <div className={cn('grid gap-4', showMovementChart && showCategoryChart ? 'lg:grid-cols-2' : 'grid-cols-1')}>
          {showMovementChart && (
            <Section title="Stock in / out" bodyClassName="p-2 sm:p-3" action={<SectionLink href="/warehouse/reports">Details</SectionLink>}>
              <RevenueTrendChart
                data={movementTrend.map((row) => ({ date: row.date, sales: row.in, purchases: row.out }))}
                showPurchases
              />
            </Section>
          )}

          {showCategoryChart && by_category.length > 0 && (
            <Section title="Stock value by category" bodyClassName="p-2 sm:p-3">
              <CategoryBarChart data={by_category} />
            </Section>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Low stock" action={<SectionLink href="/inventory">Inventory</SectionLink>} bodyClassName="px-4 pb-2 pt-1">
          <DataTable
            columns={lowStockColumns}
            rows={low_stock}
            rowKey={(row) => row.id}
            rowHref={(row) => `/inventory/product/${row.id}`}
            empty="All products are above their minimum stock."
          />
        </Section>

        <Section title="Recent purchases" action={<SectionLink href="/purchases">All purchases</SectionLink>} bodyClassName="px-4 pb-2 pt-1">
          <DataTable
            columns={purchaseColumns}
            rows={recent_purchases}
            rowKey={(row) => row.id}
            rowHref={(row) => `/purchases/${row.id}`}
            empty="No purchases recorded yet."
          />
        </Section>
      </div>

      <Section title="Recent stock movements" action={<SectionLink href="/warehouse/reports">All movements</SectionLink>} bodyClassName="px-4 pb-2 pt-1">
        <DataTable
          columns={movementColumns}
          rows={movements.slice(0, 8)}
          rowKey={(row) => `${row.id}-${row.type}`}
          empty="No stock movements recorded yet."
        />
      </Section>
    </div>
  )
}
