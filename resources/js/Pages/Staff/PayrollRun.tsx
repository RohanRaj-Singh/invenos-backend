import { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Item {
  id: number
  staff?: { id: number; display_name: string } | null
  monthly_salary: number
  salary_earned: number
  adjustments: number
  deductions: number
  net_payable: number
  paid_amount: number
  status: string
}

interface Run {
  id: number
  period_start: string
  period_end: string
  status: string
  total_earned: number
  total_paid: number
  items: Item[]
}

interface Props {
  run: Run
  canManage: boolean
}

const label = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

function PayRow({ runId, item, canManage }: { runId: number; item: Item; canManage: boolean }) {
  const outstanding = Math.max(0, Number(item.net_payable) - Number(item.paid_amount))
  const [amount, setAmount] = useState(outstanding > 0 ? String(outstanding) : '')
  const [method, setMethod] = useState('cash')

  const pay = () => {
    router.post(`/staff/payroll/runs/${runId}/items/${item.id}/pay`, { amount, method }, { preserveScroll: true })
  }

  return (
    <tr className="border-b border-border/60 last:border-0">
      <td className="px-3 py-2">{item.staff?.display_name ?? 'Staff'}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.salary_earned)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.adjustments)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.deductions)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.net_payable)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.paid_amount)}</td>
      <td className={cn('px-3 py-2 text-right tabular-nums', outstanding > 0 && 'text-amber-600')}>{formatCurrency(outstanding)}</td>
      <td className="px-3 py-2">
        <span className={cn('rounded px-1.5 py-0.5 text-xs', item.status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-muted text-muted-foreground')}>
          {label(item.status)}
        </span>
      </td>
      <td className="px-3 py-2">
        {canManage && outstanding > 0 ? (
          <div className="flex items-center justify-end gap-1.5">
            <Input type="number" min="0.01" max={outstanding} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-8 w-24" />
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="h-8 rounded-md border border-input bg-background px-1.5 text-xs">
              {['cash', 'card', 'transfer', 'easypaisa', 'jazzcash'].map((m) => <option key={m} value={m}>{label(m)}</option>)}
            </select>
            <Button size="sm" onClick={pay}>Pay</Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">{outstanding > 0 ? '' : 'Settled'}</span>
        )}
      </td>
    </tr>
  )
}

export default function PayrollRun() {
  const { run, canManage } = usePage().props as unknown as Props

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5">
      <div>
        <Link href="/staff/payroll" className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Payroll
        </Link>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
          Payroll {formatDate(run.period_start)} → {formatDate(run.period_end)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Status {label(run.status)} · Earned {formatCurrency(run.total_earned)} · Paid {formatCurrency(run.total_paid)}
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Salary items</CardTitle></CardHeader>
        <CardContent className="p-0">
          {run.items.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">No items in this run.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Staff</th>
                    <th className="px-3 py-2 font-medium text-right">Earned</th>
                    <th className="px-3 py-2 font-medium text-right">Adjustments</th>
                    <th className="px-3 py-2 font-medium text-right">Deductions</th>
                    <th className="px-3 py-2 font-medium text-right">Net</th>
                    <th className="px-3 py-2 font-medium text-right">Paid</th>
                    <th className="px-3 py-2 font-medium text-right">Outstanding</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {run.items.map((item) => <PayRow key={item.id} runId={run.id} item={item} canManage={canManage} />)}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Deductions are stored but not applied automatically: no absence or lateness policy is configured.
      </p>
    </div>
  )
}
