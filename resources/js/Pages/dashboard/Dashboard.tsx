import { router, usePage } from '@inertiajs/react'
import { Plus, ShoppingBag, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/features/auth/AuthContext'
import { MetricStrip, type Metric } from '@/features/dashboard/MetricStrip'
import { Section, SectionLink } from '@/features/dashboard/Section'
import { DataTable, type Column } from '@/features/dashboard/DataTable'
import { ActionRequired } from '@/features/dashboard/ActionRequired'
import { RevenueTrendChart } from '@/features/dashboard/RevenueTrendChart'
import { CategoryBarChart } from '@/features/dashboard/CategoryBarChart'
import { DateRangeControl, type DashboardPeriod } from '@/features/dashboard/DateRangeControl'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface SaleRow {
  id: number
  invoice_number: string
  customer_name: string | null
  date: string
  grand_total: number
  payment_status: string
}

interface LowStockRow {
  id: number
  name: string
  sku: string
  stock_quantity: number
  base_unit_name?: string | null
}

interface DashboardProps {
  period: DashboardPeriod
  metrics: any
  inventory: {
    total_value: number
    total_products: number
    low_stock: number
    out_of_stock: number
    by_category: { label: string; value: number }[]
  } | null
  receivables: number | null
  trend: { date: string; sales: number; purchases: number }[]
  paymentMix: { label: string; value: number }[]
  lowStock: LowStockRow[]
  transferSummary: { sent: number } | null
  canViewFinancial: boolean
  canViewCost: boolean
  showPaymentMix: boolean
  showPurchasesLine: boolean
}

const statusTone: Record<string, string> = {
  paid: 'text-emerald-600 dark:text-emerald-400',
  partial: 'text-amber-600 dark:text-amber-400',
  unpaid: 'text-red-600 dark:text-red-400',
}

export default function DashboardPage() {
  const { props } = usePage() as unknown as { props: DashboardProps & { company?: { name?: string } } }
  const {
    period, metrics, inventory, receivables, trend, paymentMix, lowStock,
    transferSummary, canViewFinancial, showPaymentMix, showPurchasesLine,
  } = props
  const auth = useAuth()
  const companyName = props.company?.name ?? 'Invenos'

  const periodLabel = period.from === period.to
    ? formatDate(period.from)
    : `${formatDate(period.from)} – ${formatDate(period.to)}`

  // Only headline numbers. Everything else lives in the sections below.
  const kpis: Metric[] = [
    {
      label: 'Sales',
      value: formatCurrency(metrics?.today_sales ?? 0),
      hint: periodLabel,
    },
    {
      label: 'Returns',
      value: formatCurrency(metrics?.today_returns ?? 0),
      hint: 'In this period',
    },
  ]

  if (canViewFinancial) {
    kpis.push(
      { label: 'Purchases', value: formatCurrency(metrics?.today_purchases ?? 0) },
      { label: 'Expenses', value: formatCurrency(metrics?.today_expenses ?? 0) },
      {
        label: 'Receivables',
        value: formatCurrency(receivables ?? 0),
        tone: (receivables ?? 0) > 0 ? 'warning' : 'default',
        hint: 'Outstanding from customers',
      },
    )
  } else {
    kpis.push({ label: 'Low stock', value: String(metrics?.low_stock_items ?? 0) })
  }

  const saleColumns: Column<SaleRow>[] = [
    {
      key: 'invoice',
      header: 'Invoice',
      render: (row) => <span className="font-mono text-xs text-foreground">{row.invoice_number}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <span className="block max-w-[150px] truncate text-xs text-foreground">
          {row.customer_name || 'Walk-in'}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      hideOnMobile: true,
      render: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.date)}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      numeric: true,
      render: (row) => <span className="text-xs font-medium text-foreground">{formatCurrency(row.grand_total)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      hideOnMobile: true,
      render: (row) => (
        <span className={cn('text-xs capitalize', statusTone[row.payment_status] ?? 'text-muted-foreground')}>
          {row.payment_status}
        </span>
      ),
    },
  ]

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

  const actionItems = [
    lowStock.length > 0
      ? { label: 'Products at or below minimum stock', href: '/inventory', count: lowStock.length, tone: 'warning' as const }
      : null,
    transferSummary && Number(transferSummary.sent ?? 0) > 0
      ? { label: 'Incoming transfers awaiting confirmation', href: '/transfers', count: Number(transferSummary.sent), tone: 'warning' as const }
      : null,
  ].filter(Boolean) as { label: string; href: string; count: number; tone?: 'warning' | 'negative' }[]

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6 lg:p-8">
      {/* Header: identity + actions. No hero card, no decorative pills. */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground sm:text-xl">{companyName}</h1>
            <Badge variant="secondary" className="shrink-0 text-[10px]">Retail</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{periodLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {auth.can('sales', 'create') && (
            <Button size="sm" className="h-8 gap-1.5" onClick={() => router.visit('/sales/pos')}>
              <Plus className="size-3.5" /> New sale
            </Button>
          )}
          {auth.can('purchases', 'create') && (
            <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => router.visit('/purchases/new')}>
              <ShoppingBag className="size-3.5" /> Purchase
            </Button>
          )}
          {auth.canManageCatalog && (
            <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => router.visit('/inventory/add')}>
              <Plus className="size-3.5" /> Product
            </Button>
          )}
          {auth.can('expenses', 'create') && (
            <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => router.visit('/expenses/new')}>
              <Wallet className="size-3.5" /> Expense
            </Button>
          )}
        </div>
      </div>

      {/* The period selector re-queries the server, so every number below moves. */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-1.5">
        <DateRangeControl period={period} url="/" />
        <SectionLink href="/reports">Reports</SectionLink>
      </div>

      <MetricStrip metrics={kpis} />

      <ActionRequired items={actionItems} />

      {/* Performance: one chart, plus a second only when the data supports it. */}
      <div className={cn('grid gap-4', showPaymentMix ? 'lg:grid-cols-3' : 'grid-cols-1')}>
        <Section
          title="Revenue"
          className={showPaymentMix ? 'lg:col-span-2' : undefined}
          bodyClassName="p-2 sm:p-3"
          action={<SectionLink href="/reports/sales">Sales report</SectionLink>}
        >
          <RevenueTrendChart data={trend} showPurchases={showPurchasesLine} />
        </Section>

        {showPaymentMix && (
          <Section title="Collected by method" bodyClassName="p-2 sm:p-3">
            <CategoryBarChart data={paymentMix} />
          </Section>
        )}
      </div>

      {/* Operational lists — compact tables, not statistic cards. */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section
          title="Recent sales"
          action={<SectionLink href="/sales">All sales</SectionLink>}
          bodyClassName="px-4 pb-2 pt-1"
        >
          <DataTable
            columns={saleColumns}
            rows={(metrics?.recent_sales ?? []) as SaleRow[]}
            rowKey={(row) => row.id}
            rowHref={(row) => `/sales/${row.id}`}
            empty="No sales in this period."
          />
        </Section>

        <Section
          title="Low stock"
          action={<SectionLink href="/inventory">Inventory</SectionLink>}
          bodyClassName="px-4 pb-2 pt-1"
        >
          <DataTable
            columns={lowStockColumns}
            rows={lowStock}
            rowKey={(row) => row.id}
            rowHref={(row) => `/inventory/product/${row.id}`}
            empty="All products are above their minimum stock."
          />
        </Section>
      </div>

      {inventory && inventory.by_category.length > 0 && (
        <Section
          title={`Stock value by category · ${formatCurrency(inventory.total_value)}`}
          bodyClassName="p-2 sm:p-3"
          action={<SectionLink href="/reports/stock">Stock report</SectionLink>}
        >
          <CategoryBarChart data={inventory.by_category} />
        </Section>
      )}
    </div>
  )
}
