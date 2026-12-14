import { useMemo, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { ShoppingCart, TrendingUp, Package, Users, UserRound } from 'lucide-react'
import { ReportLayout } from './components/ReportLayout'
import { ReportToolbar } from './components/ReportToolbar'
import { DateRangeFilter } from '@/features/reporting/components/DateRangeFilter'
import { useReportDateRange } from '@/features/reporting/hooks/useReportDateRange'
import { SummaryCards, type SummaryCardDef } from './components/SummaryCards'
import { ReportTable, type ColumnDef } from './components/ReportTable'
import { StatusBadge } from './components/StatusBadge'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface SaleRow {
  id: number
  invoice_number: string
  date: string
  customer?: { id: number; name: string }
  customer_name: string
  salesman?: { id: number; name: string }
  cashier?: { id: number; name: string }
  created_by?: string | null
  items_count?: number
  grand_total: number
  amount_paid: number
  outstanding_balance: number
  payment_status: string
}

interface EmployeePerformance {
  salesman_id: number | null
  employee: string
  transactions: number
  gross_sales: number
  returns: number
  net_sales: number
  average_sale: number
  outstanding: number
}

interface TopProduct {
  product_name: string
  total_qty: number
  total_revenue: number
  invoice_count: number
}

interface CustomerRow {
  customer_name: string
  invoice_count: number
  total_revenue: number
  total_paid: number
}

export default function SalesReportPage() {
  const { props } = usePage()
  const report = (props as any).report || { sales: [], meta: null, summary: {} }
  const sales: SaleRow[] = report.sales || []
  const summary = report.summary || {}
  const filters = (props as any).filters || {}
  const employees: { id: number; name: string; username: string }[] = (props as any).employees || []
  const customers: { id: number; name: string }[] = (props as any).customers || []
  const employeePerformance: EmployeePerformance[] = (props as any).employee_performance || []
  const topProductsData: TopProduct[] = (props as any).top_products || []
  const customerData: CustomerRow[] = (props as any).customer_sales || []

  const [showBreakdown, setShowBreakdown] = useState(false)

  const keep = useMemo(() => {
    const values = {
      user_id: filters.user_id,
      status: filters.status,
      contact_id: filters.contact_id,
    }

    return Object.fromEntries(
      Object.entries(values).filter(([, value]) => value !== null && value !== undefined && value !== ''),
    )
  }, [filters.user_id, filters.status, filters.contact_id])
  const range = useReportDateRange('/reports/sales', filters, { only: ['report', 'filters', 'employees', 'customers', 'employee_performance', 'top_products', 'customer_sales'], keep })

  const applyFilter = (key: string, value: string) => {
    const params: Record<string, string | number | null | undefined> = { ...filters, [key]: value || undefined }

    router.get('/reports/sales', params, {
      preserveState: true,
      preserveScroll: true,
      replace: true,
      only: ['report', 'filters', 'employees', 'customers', 'employee_performance', 'top_products', 'customer_sales'],
    })
  }

  const clearFilters = () => {
    router.get('/reports/sales', {
      preset: filters.preset || 'thisMonth',
      date_from: filters.date_from || '',
      date_to: filters.date_to || '',
    }, {
      preserveState: true,
      preserveScroll: true,
      replace: true,
      only: ['report', 'filters', 'employees', 'customers', 'employee_performance', 'top_products', 'customer_sales'],
    })
  }

  const hasAttributionFilters = Boolean(filters.user_id || filters.status || filters.contact_id)

  const cards: SummaryCardDef[] = useMemo(() => [
    { label: 'Transactions', value: String(summary.total_sales || 0) },
    { label: 'Gross Sales', value: formatCurrency(summary.gross_sales ?? summary.total_revenue ?? 0), positive: true },
    { label: 'Discounts', value: formatCurrency(summary.total_discount || 0) },
    { label: 'Returns', value: formatCurrency(summary.total_returns || 0), negative: (summary.total_returns || 0) > 0 },
    { label: 'Net Sales', value: formatCurrency(summary.net_sales ?? summary.net_revenue ?? 0), positive: true },
    { label: 'Collected', value: formatCurrency(summary.total_paid || 0) },
    { label: 'Outstanding', value: formatCurrency(summary.total_outstanding || 0), negative: (summary.total_outstanding || 0) > 0 },
    { label: 'Avg Sale', value: formatCurrency(summary.average_order || 0) },
  ], [summary])

  const columns: ColumnDef<SaleRow>[] = [
    { key: 'invoice_number', header: 'Invoice', render: (r) => <span className="font-medium font-mono text-xs">{r.invoice_number}</span>, sortable: true, sortValue: (r) => r.invoice_number },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date), sortable: true, sortValue: (r) => r.date },
    { key: 'customer', header: 'Customer', render: (r) => r.customer?.name || r.customer_name || 'Walk-in', sortable: true, sortValue: (r) => r.customer?.name || r.customer_name || '' },
    { key: 'salesman', header: 'Salesman', render: (r) => r.salesman?.name || 'Unassigned' },
    { key: 'cashier', header: 'Cashier', render: (r) => r.cashier?.name || 'Unassigned' },
    { key: 'grand_total', header: 'Total', render: (r) => formatCurrency(r.grand_total), className: 'text-right font-semibold', sortable: true, sortValue: (r) => r.grand_total },
    { key: 'amount_paid', header: 'Collected', render: (r) => <span className="text-emerald-600">{formatCurrency(r.amount_paid)}</span>, className: 'text-right', sortable: true, sortValue: (r) => r.amount_paid },
    { key: 'outstanding_balance', header: 'Outstanding', render: (r) => formatCurrency(r.outstanding_balance), className: 'text-right', sortable: true, sortValue: (r) => r.outstanding_balance },
    { key: 'payment_status', header: 'Status', render: (r) => <StatusBadge status={r.payment_status} /> },
  ]

  const employeeColumns: ColumnDef<EmployeePerformance>[] = [
    { key: 'employee', header: 'Employee', render: (r) => <span className="font-medium">{r.employee}</span>, sortable: true, sortValue: (r) => r.employee },
    { key: 'transactions', header: 'Sales', render: (r) => String(r.transactions), className: 'text-right', sortable: true, sortValue: (r) => r.transactions },
    { key: 'gross_sales', header: 'Gross Sales', render: (r) => formatCurrency(r.gross_sales), className: 'text-right', sortable: true, sortValue: (r) => r.gross_sales },
    { key: 'returns', header: 'Returns', render: (r) => formatCurrency(r.returns), className: 'text-right', sortable: true, sortValue: (r) => r.returns },
    { key: 'net_sales', header: 'Net Sales', render: (r) => <span className="font-semibold">{formatCurrency(r.net_sales)}</span>, className: 'text-right', sortable: true, sortValue: (r) => r.net_sales },
    { key: 'average_sale', header: 'Avg Sale', render: (r) => formatCurrency(r.average_sale), className: 'text-right', sortable: true, sortValue: (r) => r.average_sale },
  ]

  const productColumns: ColumnDef<TopProduct>[] = [
    { key: 'product_name', header: 'Product', render: (r) => <span className="font-medium">{r.product_name}</span>, sortable: true, sortValue: (r) => r.product_name },
    { key: 'total_qty', header: 'Qty Sold', render: (r) => r.total_qty.toLocaleString(), className: 'text-right', sortable: true, sortValue: (r) => r.total_qty },
    { key: 'invoice_count', header: 'Invoices', render: (r) => String(r.invoice_count), className: 'text-center' },
    { key: 'total_revenue', header: 'Revenue', render: (r) => formatCurrency(Number(r.total_revenue) || 0), className: 'text-right font-semibold', sortable: true, sortValue: (r) => Number(r.total_revenue) || 0 },
  ]

  const customerColumns: ColumnDef<CustomerRow>[] = [
    { key: 'customer_name', header: 'Customer', render: (r) => <span className="font-medium">{r.customer_name}</span>, sortable: true, sortValue: (r) => r.customer_name },
    { key: 'invoice_count', header: 'Invoices', render: (r) => String(r.invoice_count), className: 'text-center' },
    { key: 'total_revenue', header: 'Revenue', render: (r) => formatCurrency(Number(r.total_revenue) || 0), className: 'text-right font-semibold', sortable: true, sortValue: (r) => Number(r.total_revenue) || 0 },
    { key: 'total_paid', header: 'Collected', render: (r) => formatCurrency(Number(r.total_paid) || 0), className: 'text-right', sortable: true, sortValue: (r) => Number(r.total_paid) || 0 },
  ]

  return (
    <ReportLayout
      title="Sales Register"
      subtitle="All sales transactions with summaries"
      icon={<ShoppingCart className="size-5 text-primary" />}
      toolbar={<ReportToolbar
        csvExportUrl="/reports/sales/export/csv"
        shareUrl="/reports/share/sales"
        reportTitle="Sales Report"
        currentFilters={{
          preset: (filters as any).preset || 'thisMonth',
          date_from: filters.date_from || '',
          date_to: filters.date_to || '',
          user_id: filters.user_id ? String(filters.user_id) : '',
          status: filters.status || '',
          contact_id: filters.contact_id ? String(filters.contact_id) : '',
        }}
        onPrint={() => window.print()}
      />}
      pending={range.pending}
    >
      {/* Date presets */}
      <DateRangeFilter
        preset={range.preset}
        from={range.from}
        to={range.to}
        onPreset={(p) => range.apply(p)}
        onFromChange={range.setFrom}
        onToChange={range.setTo}
        onApplyCustom={() => range.apply('custom', range.from, range.to)}
        pending={range.pending}
      />

      <div className="flex flex-wrap items-center gap-2" data-print="hide">
        <select
          value={filters.user_id ?? ''}
          onChange={(event) => applyFilter('user_id', event.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
          aria-label="Filter by user"
          title="Matches sales where this user was salesman, cashier, or creator"
        >
          <option value="">All Users</option>
          {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
        </select>
        <select
          value={filters.status ?? ''}
          onChange={(event) => applyFilter('status', event.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
          aria-label="Filter by payment status"
        >
          <option value="">All payment statuses</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <select
          value={filters.contact_id ?? ''}
          onChange={(event) => applyFilter('contact_id', event.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
          aria-label="Filter by customer"
        >
          <option value="">All customers</option>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
        </select>
        {hasAttributionFilters && (
          <button type="button" onClick={clearFilters} className="h-9 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-foreground">
            Clear filters
          </button>
        )}
      </div>

      <SummaryCards cards={cards} />

      {/* Breakdown toggle */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowBreakdown(!showBreakdown)}
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors',
            showBreakdown ? 'bg-foreground text-background border-foreground' : 'bg-background text-muted-foreground border-border hover:text-foreground',
          )}
        >
          <TrendingUp className="size-3.5" />
          {showBreakdown ? 'Hide Breakdown' : 'Show Breakdown'}
        </button>
      </div>

      {/* Breakdown sections */}
      {showBreakdown && (
        <div className="space-y-5">
          {/* Top Products */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Package className="size-4 text-muted-foreground" />
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Top Products</h3>
            </div>
            {topProductsData.length > 0 ? (
              <ReportTable
                columns={productColumns}
                data={topProductsData}
                keyExtractor={(r) => r.product_name}
                pageSize={10}
                emptyMessage="No product data available."
              />
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">No data — try a wider date range.</div>
            )}
          </div>

          {/* By Customer */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Users className="size-4 text-muted-foreground" />
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">By Customer</h3>
            </div>
            {customerData.length > 0 ? (
              <ReportTable
                columns={customerColumns}
                data={customerData}
                keyExtractor={(r) => r.customer_name}
                pageSize={10}
                emptyMessage="No customer data available."
              />
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">No data — try a wider date range.</div>
            )}
          </div>

          {/* By Employee (grouped by salesman attribution) */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <UserRound className="size-4 text-muted-foreground" />
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">By Employee</h3>
            </div>
            <ReportTable
              columns={employeeColumns}
              data={employeePerformance}
              keyExtractor={(r) => String(r.salesman_id ?? 'unassigned')}
              pageSize={10}
              emptyMessage="No employee-attributed sales in this period."
            />
          </div>
        </div>
      )}

      <ReportTable
        columns={columns}
        data={sales}
        keyExtractor={(r) => String(r.id)}
        pageSize={25}
        searchable
        searchPlaceholder="Search by invoice or customer..."
        onSearch={(data, q) =>
          data.filter((r) =>
            r.invoice_number.toLowerCase().includes(q) ||
            (r.customer?.name || r.customer_name || '').toLowerCase().includes(q)
          )
        }
        emptyMessage="No sales found in this date range."
      />
    </ReportLayout>
  )
}
