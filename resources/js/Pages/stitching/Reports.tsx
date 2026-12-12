import { useState } from 'react'
import { Head, router } from '@inertiajs/react'
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  Hammer,
  Receipt,
  TriangleAlert,
  Wallet,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { StatusOption, TailorOption } from '@/features/stitching/types'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ReportFilters {
  date_from: string | null
  date_to: string | null
  tailor_id: number | null
  status: string | null
  payment_status: string | null
  garment_type_id: number | null
}

interface ReportsProps {
  operational: {
    received: number
    completed: number
    in_progress: number
    overdue: number
    by_status: { value: string; label: string; count: number }[]
    by_tailor: { tailor_id: number | null; tailor_name: string; count: number }[]
    by_garment: { garment_type_id: number | null; garment_name: string; orders: number; pieces: number }[]
    average_completion_hours: number | null
  }
  financial: {
    order_value: string
    stitching_charges: string
    discounts: string
    collected: string
    outstanding: string
    refund_due: string
    cancelled_value: string
    cancelled_count: number
    reversed: string
    reversed_count: number
    by_method: { method: string; total: string; payments: number }[]
  }
  filters: ReportFilters
  statuses: StatusOption[]
  paymentStatuses: StatusOption[]
  tailors: TailorOption[]
  garmentTypes: { id: number; name: string }[]
}

const selectClass =
  'h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring'

export default function StitchingReportsPage({
  operational,
  financial,
  filters,
  statuses,
  paymentStatuses,
  tailors,
  garmentTypes,
}: ReportsProps) {
  const [dateFrom, setDateFrom] = useState(filters.date_from ?? '')
  const [dateTo, setDateTo] = useState(filters.date_to ?? '')

  const apply = (patch: Record<string, unknown> = {}) => {
    router.get(
      '/stitching/reports',
      {
        date_from: dateFrom,
        date_to: dateTo,
        tailor_id: filters.tailor_id ?? '',
        status: filters.status ?? '',
        payment_status: filters.payment_status ?? '',
        garment_type_id: filters.garment_type_id ?? '',
        ...patch,
      },
      { preserveState: true, preserveScroll: true, replace: true },
    )
  }

  const exportQuery = new URLSearchParams(
    Object.entries({
      date_from: dateFrom,
      date_to: dateTo,
      tailor_id: filters.tailor_id ?? '',
      status: filters.status ?? '',
      payment_status: filters.payment_status ?? '',
      garment_type_id: filters.garment_type_id ?? '',
    })
      .filter(([, value]) => value !== '' && value !== null && value !== undefined)
      .map(([key, value]) => [key, String(value)]),
  ).toString()

  const hasFilters = Boolean(
    filters.date_from || filters.date_to || filters.tailor_id || filters.status || filters.payment_status || filters.garment_type_id,
  )

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Head title="Stitching Reports" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <BarChart3 className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Stitching</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Stitching Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Operational and financial summaries for this company. Cancelled orders are never counted as receivables.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-9 gap-1.5"
          onClick={() => window.location.assign(`/stitching/reports/export?${exportQuery}`)}
        >
          <Download className="size-4" />
          Export CSV
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="h-10 w-36" aria-label="From date" />
        <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="h-10 w-36" aria-label="To date" />
        <Button size="sm" variant="secondary" className="h-10" onClick={() => apply()}>
          Apply dates
        </Button>
        <select
          value={filters.tailor_id ?? ''}
          onChange={(event) => apply({ tailor_id: event.target.value })}
          className={selectClass}
          aria-label="Tailor"
        >
          <option value="">All tailors</option>
          {tailors.map((tailor) => (
            <option key={tailor.id} value={tailor.id}>
              {tailor.name}
            </option>
          ))}
        </select>
        <select
          value={filters.status ?? ''}
          onChange={(event) => apply({ status: event.target.value })}
          className={selectClass}
          aria-label="Production status"
        >
          <option value="">All production statuses</option>
          {statuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
        <select
          value={filters.payment_status ?? ''}
          onChange={(event) => apply({ payment_status: event.target.value })}
          className={selectClass}
          aria-label="Payment status"
        >
          <option value="">All payment statuses</option>
          {paymentStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
        <select
          value={filters.garment_type_id ?? ''}
          onChange={(event) => apply({ garment_type_id: event.target.value })}
          className={selectClass}
          aria-label="Garment type"
        >
          <option value="">All garment types</option>
          {garmentTypes.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 text-muted-foreground"
            onClick={() => {
              setDateFrom('')
              setDateTo('')
              router.get('/stitching/reports', {}, { preserveState: true, replace: true })
            }}
          >
            <X className="size-3.5" /> Clear
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Metric icon={Receipt} label="Orders received" value={String(operational.received)} tone="text-blue-600 bg-blue-50 dark:bg-blue-500/10" />
        <Metric icon={Hammer} label="In progress" value={String(operational.in_progress)} tone="text-amber-600 bg-amber-50 dark:bg-amber-500/10" />
        <Metric icon={CheckCircle2} label="Completed" value={String(operational.completed)} tone="text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10" />
        <Metric icon={TriangleAlert} label="Overdue" value={String(operational.overdue)} tone="text-red-600 bg-red-50 dark:bg-red-500/10" />
        <Metric
          icon={Clock}
          label="Avg completion"
          value={operational.average_completion_hours === null ? '—' : `${operational.average_completion_hours} h`}
          tone="text-violet-600 bg-violet-50 dark:bg-violet-500/10"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Orders by production status</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={['Status', 'Orders']}
              rows={operational.by_status.map((row) => [row.label, String(row.count)])}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Orders by tailor</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={['Tailor', 'Orders']}
              rows={operational.by_tailor.map((row) => [row.tailor_name, String(row.count)])}
              empty="No orders assigned yet."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Orders by garment type</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={['Garment', 'Orders', 'Pieces']}
              rows={operational.by_garment.map((row) => [row.garment_name, String(row.orders), String(row.pieces)])}
              empty="No garments ordered yet."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment methods</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={['Method', 'Payments', 'Amount']}
              rows={financial.by_method.map((row) => [titleCase(row.method), String(row.payments), formatCurrency(Number(row.total))])}
              empty="No payments collected in this period."
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center gap-2">
          <Wallet className="size-4 text-primary" />
          <CardTitle>Financial summary</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <MoneyMetric label="Order value" value={financial.order_value} />
          <MoneyMetric label="Stitching charges" value={financial.stitching_charges} />
          <MoneyMetric label="Discounts" value={financial.discounts} />
          <MoneyMetric label="Collected" value={financial.collected} tone="text-emerald-600" />
          <MoneyMetric label="Outstanding" value={financial.outstanding} tone="text-amber-600" />
          <MoneyMetric label="Refund due" value={financial.refund_due} tone="text-red-600" />
          <MoneyMetric label="Cancelled value" value={financial.cancelled_value} hint={`${financial.cancelled_count} orders`} />
          <MoneyMetric label="Reversed payments" value={financial.reversed} hint={`${financial.reversed_count} reversals`} />
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Order value, outstanding and refund due come from the orders matching the filters. Collected and reversed amounts
        are cash movements by payment date. A cancelled order contributes to cancelled value and refund due, never to
        outstanding receivables.
      </p>
    </div>
  )
}

function Metric({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof BarChart3
  label: string
  value: string
  tone: string
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <div className={cn('mb-2 flex size-9 items-center justify-center rounded-xl', tone)}>
        <Icon className="size-4" />
      </div>
      <div className="text-xl font-semibold leading-tight">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  )
}

function MoneyMetric({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-3">
      <div className={cn('text-sm font-semibold', tone)}>{formatCurrency(Number(value))}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      {hint && <div className="text-[10px] text-muted-foreground/80">{hint}</div>}
    </div>
  )
}

function SimpleTable({
  headers,
  rows,
  empty = 'No data for these filters.',
}: {
  headers: string[]
  rows: string[][]
  empty?: string
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {headers.map((header) => (
              <th key={header} className="px-4 py-2.5">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="px-4 py-8 text-center text-muted-foreground">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={index} className="border-b border-border last:border-b-0">
                {row.map((cell, position) => (
                  <td key={position} className={cn('px-4 py-2.5', position === 0 ? 'font-medium' : 'text-muted-foreground')}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

function titleCase(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}
