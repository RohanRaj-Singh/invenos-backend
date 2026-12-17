import { usePage } from '@inertiajs/react'
import { Users } from 'lucide-react'
import { ReportLayout } from './components/ReportLayout'
import { ReportToolbar } from './components/ReportToolbar'
import { SummaryCards } from './components/SummaryCards'
import { ReportTable, type ColumnDef } from './components/ReportTable'
import { formatCurrency } from '@/lib/format'
import { DateRangeFilter } from '@/features/reporting/components/DateRangeFilter'
import { useReportDateRange } from '@/features/reporting/hooks/useReportDateRange'

interface CustomerRow {
  customer_id: number
  customer_name: string
  invoice_count: number
  total_revenue: number
  total_paid: number
  total_discount: number
}

export default function CustomerSalesReport() {
  const { props } = usePage()
  const report = (props as any).report || { rows: [] }
  const filters = (props as any).filters || {}
  const rows: CustomerRow[] = report.rows || []
  const range = useReportDateRange('/reports/sales/by-customer', filters, { only: ['report', 'filters'] })

  const revenue = rows.reduce((sum, row) => sum + Number(row.total_revenue || 0), 0)
  const paid = rows.reduce((sum, row) => sum + Number(row.total_paid || 0), 0)

  const columns: ColumnDef<CustomerRow>[] = [
    { key: 'customer_name', header: 'Customer', render: (r) => <span className="font-medium">{r.customer_name || 'Walk-in'}</span>, sortable: true, sortValue: (r) => r.customer_name },
    { key: 'invoice_count', header: 'Invoices', className: 'text-right', sortable: true, sortValue: (r) => r.invoice_count, render: (r) => <span className="tabular-nums">{r.invoice_count}</span> },
    { key: 'total_revenue', header: 'Revenue', className: 'text-right', sortable: true, sortValue: (r) => r.total_revenue, render: (r) => <span className="tabular-nums">{formatCurrency(r.total_revenue)}</span> },
    { key: 'total_paid', header: 'Paid', className: 'text-right', sortable: true, sortValue: (r) => r.total_paid, render: (r) => <span className="tabular-nums">{formatCurrency(r.total_paid)}</span> },
    { key: 'total_discount', header: 'Discount', className: 'text-right', sortable: true, sortValue: (r) => r.total_discount, render: (r) => <span className="tabular-nums">{formatCurrency(r.total_discount)}</span> },
  ]

  return (
    <ReportLayout
      title="Sales by Customer"
      subtitle="Gross sales grouped per customer for the selected period"
      icon={<Users className="size-5 text-primary" />}
      toolbar={<ReportToolbar reportTitle="Sales by Customer" onPrint={() => window.print()} />}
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
        { label: 'Customers', value: String(rows.length) },
        { label: 'Revenue', value: formatCurrency(revenue), positive: true },
        { label: 'Paid', value: formatCurrency(paid) },
      ]} />

      <ReportTable
        columns={columns}
        data={rows}
        keyExtractor={(r) => String(r.customer_id ?? r.customer_name)}
        pageSize={25}
        searchable
        searchPlaceholder="Search customer..."
        onSearch={(data, q) => data.filter((r) => (r.customer_name || '').toLowerCase().includes(q.toLowerCase()))}
        emptyMessage="No customer sales in this period."
      />
    </ReportLayout>
  )
}
