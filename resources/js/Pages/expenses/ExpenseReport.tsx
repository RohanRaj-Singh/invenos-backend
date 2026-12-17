import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/format'

interface Row {
  category?: string
  method?: string
  count: number
  total: number
}

interface Props {
  report: {
    period: { from: string; to: string }
    total: number
    count: number
    by_category: Row[]
    by_method: Row[]
  }
  filters: { date_from: string; date_to: string }
}

export default function ExpenseReport() {
  const { report, filters } = usePage().props as unknown as Props
  const [from, setFrom] = useState(filters.date_from)
  const [to, setTo] = useState(filters.date_to)

  const apply = () => router.get('/expenses/report', { date_from: from, date_to: to }, { preserveState: true })

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Expense Report</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Operating expenses only. Staff pay and advances are in the Staff ledger; owner withdrawals are not expenses.
          </p>
        </div>
        <BarChart3 className="size-6 text-primary" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-40" />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-40" />
        <Button variant="outline" size="sm" onClick={apply}>Apply</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Total Expenses</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">{formatCurrency(report.total)}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Records</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">{report.count}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Period</CardTitle></CardHeader><CardContent><p className="text-sm">{report.period.from} → {report.period.to}</p></CardContent></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm">By Category</CardTitle></CardHeader>
          <CardContent className="p-0">
            {report.by_category.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No expenses in this period.</p>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground"><th className="px-4 py-2 font-medium">Category</th><th className="px-4 py-2 font-medium text-right">Count</th><th className="px-4 py-2 font-medium text-right">Total</th></tr></thead>
                <tbody>
                  {report.by_category.map((row) => (
                    <tr key={row.category} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-2">{row.category}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{row.count}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">By Payment Method</CardTitle></CardHeader>
          <CardContent className="p-0">
            {report.by_method.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No expenses in this period.</p>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground"><th className="px-4 py-2 font-medium">Method</th><th className="px-4 py-2 font-medium text-right">Count</th><th className="px-4 py-2 font-medium text-right">Total</th></tr></thead>
                <tbody>
                  {report.by_method.map((row) => (
                    <tr key={row.method} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-2 capitalize">{row.method}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{row.count}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
