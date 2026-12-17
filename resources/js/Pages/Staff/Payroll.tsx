import { useForm, usePage, router } from '@inertiajs/react'
import { BadgeDollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Run {
  id: number
  period_start: string
  period_end: string
  status: string
  total_earned: number
  total_paid: number
  items_count: number
}

interface Salary {
  id: number
  staff_profile_id: number
  monthly_salary: number
  effective_from: string
  staff?: { id: number; display_name: string } | null
}

interface Props {
  runs: Run[]
  salaries: Salary[]
  staffOptions: { id: number; display_name: string; category: string }[]
  canManage: boolean
}

const label = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
const selectClass = 'h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring'

export default function StaffPayroll() {
  const { runs, salaries, staffOptions, canManage } = usePage().props as unknown as Props

  const salaryForm = useForm({ staff_profile_id: '', monthly_salary: '', effective_from: new Date().toISOString().slice(0, 10), notes: '' })
  const runForm = useForm({
    period_start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    period_end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10),
  })

  const saveSalary = () => salaryForm.post('/staff/payroll/salaries', { preserveScroll: true })
  const createRun = () => runForm.post('/staff/payroll/runs', { preserveScroll: true })
  const approve = (id: number) => router.post(`/staff/payroll/runs/${id}/approve`, {}, { preserveScroll: true })
  const pay = (id: number) => {
    if (!window.confirm('Pay this payroll run in cash? Salary obligations were already posted on approval.')) return
    router.post(`/staff/payroll/runs/${id}/pay`, { method: 'cash' }, { preserveScroll: true })
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Payroll</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Salary is an obligation when a run is approved and a settlement when paid. Deductions are recorded but not applied automatically.
          </p>
        </div>
        <BadgeDollarSign className="size-6 text-primary" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm">Salary Configuration</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {canManage && (
              <div className="grid gap-2 sm:grid-cols-2">
                <select className={selectClass} value={salaryForm.data.staff_profile_id} onChange={(e) => salaryForm.setData('staff_profile_id', e.target.value)}>
                  <option value="">Staff member...</option>
                  {staffOptions.map((s) => <option key={s.id} value={s.id}>{s.display_name} · {label(s.category)}</option>)}
                </select>
                <Input type="number" min="0" className="h-9" placeholder="Monthly salary" value={salaryForm.data.monthly_salary} onChange={(e) => salaryForm.setData('monthly_salary', e.target.value)} />
                <Input type="date" className="h-9" value={salaryForm.data.effective_from} onChange={(e) => salaryForm.setData('effective_from', e.target.value)} />
                <Button size="sm" onClick={saveSalary} disabled={salaryForm.processing}>Save salary</Button>
              </div>
            )}
            {salaries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No salaries configured.</p>
            ) : (
              <div className="rounded-md border border-border text-xs">
                {salaries.map((salary) => (
                  <div key={salary.id} className="flex items-center justify-between border-b border-border/60 px-2 py-1.5 last:border-0">
                    <span>{salary.staff?.display_name ?? `Staff #${salary.staff_profile_id}`}</span>
                    <span className="tabular-nums">{formatCurrency(salary.monthly_salary)} · from {formatDate(salary.effective_from)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Create Payroll Run</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {canManage && (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input type="date" className="h-9" value={runForm.data.period_start} onChange={(e) => runForm.setData('period_start', e.target.value)} />
                  <Input type="date" className="h-9" value={runForm.data.period_end} onChange={(e) => runForm.setData('period_end', e.target.value)} />
                </div>
                <Button size="sm" onClick={createRun} disabled={runForm.processing}>Create draft run</Button>
                <p className="text-[11px] text-muted-foreground">One run per period. Each active staff member with a salary gets one item; no attendance deduction is applied.</p>
              </>
            )}
            {runForm.errors.period_start && <p className="text-xs text-red-500">{runForm.errors.period_start}</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Payroll Runs</CardTitle></CardHeader>
        <CardContent className="p-0">
          {runs.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No payroll runs yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Period</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium text-right">Staff</th>
                  <th className="px-4 py-2 font-medium text-right">Earned</th>
                  <th className="px-4 py-2 font-medium text-right">Paid</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-2 whitespace-nowrap">{formatDate(run.period_start)} → {formatDate(run.period_end)}</td>
                    <td className="px-4 py-2">
                      <span className={cn('rounded px-1.5 py-0.5 text-xs', run.status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : run.status === 'approved' ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400' : 'bg-muted text-muted-foreground')}>
                        {label(run.status)}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">{run.items_count}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(run.total_earned)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(run.total_paid)}</td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <Button size="sm" variant="ghost" onClick={() => router.visit(`/staff/payroll/runs/${run.id}`)}>Open</Button>
                      {canManage && run.status === 'draft' && <Button size="sm" variant="outline" onClick={() => approve(run.id)}>Approve</Button>}
                      {canManage && run.status === 'approved' && <Button size="sm" onClick={() => pay(run.id)}>Pay cash</Button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
