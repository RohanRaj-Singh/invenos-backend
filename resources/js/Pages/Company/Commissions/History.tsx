import { Head, router, usePage } from '@inertiajs/react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'
import CommissionTabs from './CommissionTabs'

const statusVariant = (status: string) =>
  status === 'paid' ? 'default' : status === 'approved' ? 'outline' : status === 'void' ? 'secondary' : 'outline'

export default function CommissionHistoryPage() {
  const { props } = usePage<any>()
  const calculations = props.calculations ?? []
  const employees = props.employees ?? []
  const filters = props.filters ?? {}
  const summary = props.summary ?? {}
  const live = props.live ?? { employees: [] }
  const liveRange = props.live_range ?? {}

  const applyFilters = (patch: Record<string, string | number | null | undefined>) => {
    const next = Object.fromEntries(
      Object.entries({ ...filters, ...patch }).filter(([, value]) => value !== null && value !== undefined && value !== ''),
    ) as Record<string, string | number>

    router.get('/company/commissions', next, { preserveState: true, preserveScroll: true, replace: true })
  }

  const hasFilters = Boolean(filters.user_id || filters.status || filters.date_from || filters.date_to)

  return (
    <>
      <Head title="Commission History" />
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Commission History</h1>
          <p className="text-sm text-muted-foreground">Every calculation, with its lifecycle state.</p>
        </div>

        <CommissionTabs />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {[
            { label: 'Live earned', value: summary.live ?? 0 },
            { label: 'Draft', value: summary.draft ?? 0 },
            { label: 'Approved payable', value: summary.approved ?? 0 },
            { label: 'Paid', value: summary.paid ?? 0 },
            { label: 'Outstanding', value: summary.outstanding ?? 0 },
            { label: 'Pending adjustments', value: summary.pending_adjustments ?? 0 },
          ].map((card) => (
            <Card key={card.label}>
              <CardContent className="p-3">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{card.label}</div>
                <div className="text-lg font-semibold tabular-nums">{formatCurrency(card.value)}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.user_id ?? ''}
            onChange={(e) => applyFilters({ user_id: e.target.value })}
            className="h-9 w-56 rounded-lg border border-input bg-background px-2.5 text-sm"
          >
            <option value="">All employees</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <select
            value={filters.status ?? ''}
            onChange={(e) => applyFilters({ status: e.target.value })}
            className="h-9 w-40 rounded-lg border border-input bg-background px-2.5 text-sm"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="paid">Paid</option>
            <option value="void">Void</option>
          </select>
          <input
            type="date"
            aria-label="From period"
            value={filters.date_from ?? ''}
            onChange={(e) => applyFilters({ date_from: e.target.value })}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <input
            type="date"
            aria-label="To period"
            value={filters.date_to ?? ''}
            onChange={(e) => applyFilters({ date_to: e.target.value })}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
          />
          {hasFilters && (
            <button type="button" onClick={() => router.get('/company/commissions')} className="text-xs text-muted-foreground underline hover:text-foreground">
              Clear filters
            </button>
          )}
        </div>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">Live performance</h2>
              <p className="text-xs text-muted-foreground">{liveRange.from} → {liveRange.to} · read-only, not finalized</p>
            </div>
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Employee</th>
                  <th className="px-4 py-2 font-medium">Eligible sales</th>
                  <th className="px-4 py-2 font-medium">Net sales</th>
                  <th className="px-4 py-2 font-medium">Commission earned</th>
                  <th className="px-4 py-2 font-medium">Approved</th>
                  <th className="px-4 py-2 font-medium">Paid</th>
                  <th className="px-4 py-2 font-medium">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {live.employees.map((row: any) => (
                  <tr key={row.user_id}>
                    <td className="px-4 py-3 font-medium">{row.employee}</td>
                    <td className="px-4 py-3 tabular-nums">{row.eligible_sales}</td>
                    <td className="px-4 py-3 tabular-nums">{formatCurrency(row.net_sales)}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold">{formatCurrency(row.commission_earned)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatCurrency(row.approved ?? 0)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatCurrency(row.paid ?? 0)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatCurrency(row.outstanding ?? 0)}</td>
                  </tr>
                ))}
                {live.employees.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">No live commission for this period.</td></tr>}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Employee</th>
                  <th className="px-4 py-2 font-medium">Period</th>
                  <th className="px-4 py-2 font-medium">Base</th>
                  <th className="px-4 py-2 font-medium">Commission</th>
                  <th className="px-4 py-2 font-medium">Adjustments</th>
                  <th className="px-4 py-2 font-medium">Net</th>
                  <th className="px-4 py-2 font-medium">Paid</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {calculations.map((calc: any) => (
                  <tr key={calc.id} className="cursor-pointer hover:bg-muted/40" onClick={() => router.visit(`/company/commissions/${calc.id}`)}>
                    <td className="px-4 py-3 font-medium">{calc.employee}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{calc.period_start} → {calc.period_end}</td>
                    <td className="px-4 py-3 tabular-nums">{formatCurrency(calc.total_base)}</td>
                    <td className="px-4 py-3 tabular-nums font-medium">{formatCurrency(calc.total_commission)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatCurrency(calc.adjustments)}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold">{formatCurrency(calc.net_commission)}</td>
                    <td className="px-4 py-3 tabular-nums">{calc.paid_amount == null ? '—' : formatCurrency(calc.paid_amount)}</td>
                    <td className="px-4 py-3"><Badge variant={statusVariant(calc.status) as any}>{calc.status}</Badge></td>
                    <td className="px-4 py-3 text-right text-xs text-muted-foreground">View</td>
                  </tr>
                ))}
                {calculations.length === 0 && <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">No calculations yet.</td></tr>}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
