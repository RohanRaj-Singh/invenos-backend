import { usePage } from '@inertiajs/react'
import { TrendingUp } from 'lucide-react'
import { ReportLayout } from './components/ReportLayout'
import { ReportToolbar } from './components/ReportToolbar'
import { SummaryCards } from './components/SummaryCards'
import { ReportTable, type ColumnDef } from './components/ReportTable'
import { formatCurrency } from '@/lib/format'
import { DateRangeFilter } from '@/features/reporting/components/DateRangeFilter'
import { useReportDateRange } from '@/features/reporting/hooks/useReportDateRange'

interface ProductRow {
  product_id: number
  product_name: string
  total_qty: number
  total_revenue: number
  invoice_count: number
}

export default function TopProductsReport() {
  const { props } = usePage()
  const report = (props as any).report || { products: [] }
  const filters = (props as any).filters || {}
  const rows: ProductRow[] = report.products || []
  const range = useReportDateRange('/reports/sales/top-products', filters, { only: ['report', 'filters'] })

  const quantity = rows.reduce((sum, row) => sum + Number(row.total_qty || 0), 0)
  const revenue = rows.reduce((sum, row) => sum + Number(row.total_revenue || 0), 0)

  const columns: ColumnDef<ProductRow>[] = [
    { key: 'product_name', header: 'Product', render: (r) => <span className="font-medium">{r.product_name}</span>, sortable: true, sortValue: (r) => r.product_name },
    { key: 'total_qty', header: 'Qty sold', className: 'text-right', sortable: true, sortValue: (r) => r.total_qty, render: (r) => <span className="tabular-nums">{r.total_qty}</span> },
    { key: 'total_revenue', header: 'Revenue', className: 'text-right', sortable: true, sortValue: (r) => r.total_revenue, render: (r) => <span className="tabular-nums">{formatCurrency(r.total_revenue)}</span> },
    { key: 'invoice_count', header: 'Invoices', className: 'text-right', sortable: true, sortValue: (r) => r.invoice_count, render: (r) => <span className="tabular-nums">{r.invoice_count}</span> },
  ]

  return (
    <ReportLayout
      title="Top Products"
      subtitle="Best-selling products by revenue for the selected period"
      icon={<TrendingUp className="size-5 text-primary" />}
      toolbar={<ReportToolbar reportTitle="Top Products" onPrint={() => window.print()} />}
      pending={range.pending}
    >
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

      <SummaryCards cards={[
        { label: 'Products', value: String(rows.length) },
        { label: 'Quantity', value: String(quantity) },
        { label: 'Revenue', value: formatCurrency(revenue), positive: true },
      ]} />

      <ReportTable
        columns={columns}
        data={rows}
        keyExtractor={(r) => String(r.product_id ?? r.product_name)}
        pageSize={25}
        searchable
        searchPlaceholder="Search product..."
        onSearch={(data, q) => data.filter((r) => (r.product_name || '').toLowerCase().includes(q.toLowerCase()))}
        emptyMessage="No product sales in this period."
      />
    </ReportLayout>
  )
}
