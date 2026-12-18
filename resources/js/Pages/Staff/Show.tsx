import { useMemo, useState } from 'react'
import { Link, router, useForm, usePage } from '@inertiajs/react'
import { ArrowLeft, CalendarCheck, KeyRound, Pencil, Plus, UserRound, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface StaffDetail {
  id: number
  display_name: string
  designation: string | null
  phone: string | null
  email: string | null
  status: string
  joined_on: string | null
  notes: string | null
  user?: { id: number; name: string; username: string; email: string } | null
  contact?: { id: number; name: string; phone: string } | null
}

interface TypeSummary {
  earned: number
  paid: number
  advance: number
  returned: number
  outstanding: number
}

interface Summary {
  balance: number
  payable: number
  advance_receivable: number
  by_type: Record<string, TypeSummary>
  entries: number
}

interface Row {
  id: number
  date: string
  entry_type: string
  kind: string
  direction: string
  amount: number
  balance: number
  description: string | null
  reference: string | null
  method: string | null
  reversed_at: string | null
  reversal_of_id: number | null
  created_by: string | null
}

interface Props {
  staff: StaffDetail
  summary: Summary
  statement: { period: { from: string; to: string }; opening_balance: number; closing_balance: number; rows: Row[] }
  filters: { date_from: string | null; date_to: string | null }
  actions: { value: string; entry_type: string; kind: string }[]
  monthlySalary: number | null
  salaryPayments: { id: number; date: string; amount: number; method: string | null; description: string | null }[]
  totalSalaryPaid: number
  attendanceSummary: Record<string, number>
  attendanceMonth: string
  access: { id: number; name: string; username: string; email: string; role: string | null; status: string | null; capabilities_url: string } | null
  canManage: boolean
}

const TYPE_LABELS: Record<string, string> = {
  salary: 'Salary',
  production: 'Labour / job work',
  commission: 'Work commission',
  advance: 'Advance',
  reimbursement: 'Reimbursement',
  other: 'Other',
}

const KIND_LABELS: Record<string, string> = {
  earned: 'Earned',
  paid: 'Paid',
  advance: 'Advance',
  returned: 'Returned',
  reversal: 'Reversal',
}

const ACTION_LABELS: Record<string, string> = {
  salary_earned: 'Salary earned',
  salary_paid: 'Pay salary',
  advance_given: 'Give advance',
  advance_returned: 'Money returned',
  labour_earned: 'Labour earned',
  labour_paid: 'Pay labour charges',
  commission_earned: 'Work commission earned',
  commission_paid: 'Pay work commission',
  reimbursement: 'Expense reimbursement',
  other_adjustment: 'Other adjustment',
}

const label = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
const selectClass = 'h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring'

type Tab = 'summary' | 'ledger' | 'attendance' | 'access' | 'details'

export default function StaffShow() {
  const props = usePage().props as unknown as Props
  const { staff, summary, statement, actions, monthlySalary, salaryPayments, totalSalaryPaid, attendanceSummary, attendanceMonth, access, canManage } = props

  const [tab, setTab] = useState<Tab>('summary')
  const [from, setFrom] = useState(statement.period.from)
  const [to, setTo] = useState(statement.period.to)

  const form = useForm({
    action: 'salary_earned',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    method: 'cash',
    description: '',
    reference: '',
    notes: '',
    event_key: crypto.randomUUID(),
  })

  const salaryForm = useForm({
    staff_profile_id: String(staff.id),
    monthly_salary: monthlySalary === null ? '' : String(monthlySalary),
    effective_from: new Date().toISOString().slice(0, 10),
  })

  const saveSalary = () => salaryForm.post('/staff/payroll/salaries', { preserveScroll: true })

  // One action: expense + staff ledger + cash, handled server-side.
  const payForm = useForm({
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    method: 'cash',
    description: '',
    event_key: crypto.randomUUID(),
  })

  const paySalary = () => payForm.post(`/staff/${staff.id}/salary`, {
    preserveScroll: true,
    onSuccess: () => {
      payForm.setData('amount', '')
      payForm.setData('description', '')
      payForm.setData('event_key', crypto.randomUUID())
    },
  })

  const selected = actions.find((action) => action.value === form.data.action)
  const needsMethod = selected ? ['paid', 'advance', 'returned'].includes(selected.kind) : false
  const needsDescription = selected?.kind === 'earned'

  const submit = () => {
    form.post(`/staff/${staff.id}/entries`, {
      preserveScroll: true,
      onSuccess: () => {
        form.setData('amount', '')
        form.setData('description', '')
        form.setData('reference', '')
        form.setData('event_key', crypto.randomUUID())
      },
    })
  }

  const reverse = (row: Row) => {
    if (!window.confirm('Reverse this entry? A compensating entry and cash reversal will be recorded.')) return
    router.post(`/staff/${staff.id}/entries/${row.id}/reverse`, { reason: 'Reversed from staff profile' }, { preserveScroll: true })
  }

  const applyRange = () => {
    router.get(`/staff/${staff.id}`, { date_from: from, date_to: to }, { preserveState: true, preserveScroll: true })
  }

  const totalPaid = useMemo(
    () => Object.values(summary.by_type || {}).reduce((sum, row) => sum + Number(row.paid || 0), 0),
    [summary.by_type],
  )

  const breakdown = useMemo(
    () => Object.entries(summary.by_type || {}).filter(([, row]) => row.earned || row.paid || row.advance || row.returned),
    [summary.by_type],
  )

  const tabs: { id: Tab; label: string }[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'ledger', label: 'Ledger' },
    { id: 'attendance', label: 'Attendance' },
    ...(access ? [{ id: 'access' as Tab, label: 'Login Access' }] : []),
    { id: 'details', label: 'Details' },
  ]

  const error = (key: string) => (form.errors as Record<string, string>)[key]

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div>
        <Link href="/staff" className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> All staff
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{staff.display_name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {[staff.designation, staff.phone, staff.email].filter(Boolean).join(' · ') || 'No contact details'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px]">{label(staff.status)}</Badge>
              <Badge variant="outline" className="text-[10px]">{staff.user ? `Has login · ${staff.user.username}` : 'No login'}</Badge>
              {staff.contact && <Badge variant="outline" className="text-[10px]">Contact: {staff.contact.name}</Badge>}
            </div>
          </div>
          <div className="rounded-xl border border-border px-4 py-3 text-right">
            <p className="text-[11px] text-muted-foreground">Net balance</p>
            <p className={cn('text-lg font-semibold tabular-nums', summary.balance < 0 && 'text-amber-600')}>{formatCurrency(summary.balance)}</p>
            <p className="text-[10px] text-muted-foreground">{summary.balance >= 0 ? 'Business owes them' : 'They owe the business'}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              'px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
              tab === item.id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ── Summary ── */}
      {tab === 'summary' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Default monthly salary</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">{monthlySalary === null ? 'Not set' : formatCurrency(monthlySalary)}</p><p className="text-[11px] text-muted-foreground">Reference only</p></CardContent></Card>
            <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Total salary paid</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">{formatCurrency(totalSalaryPaid)}</p></CardContent></Card>
            <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Last salary payment</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">{salaryPayments[0] ? formatCurrency(salaryPayments[0].amount) : '—'}</p><p className="text-[11px] text-muted-foreground">{salaryPayments[0] ? formatDate(salaryPayments[0].date) : 'No payments yet'}</p></CardContent></Card>
            <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Advance outstanding</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums text-amber-600">{formatCurrency(summary.advance_receivable)}</p></CardContent></Card>
          </div>

          <Card>
            <CardContent className="p-4 text-sm">
              <p><strong>Net balance:</strong> {formatCurrency(summary.balance)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Positive balance means the business owes this person. Negative balance means this person owes the business.
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><CalendarCheck className="size-4" /> Attendance · {attendanceMonth}</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {['present', 'absent', 'leave', 'half_day', 'holiday'].map((status) => (
                  <div key={status} className="flex justify-between"><span className="text-muted-foreground">{label(status)}</span><span className="tabular-nums">{attendanceSummary[status] ?? 0}</span></div>
                ))}
                <Button variant="outline" size="sm" onClick={() => router.visit('/staff/attendance')}>Open attendance</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><UserRound className="size-4" /> Identity</CardTitle></CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p><span className="text-muted-foreground">Login:</span> {access ? `@${access.username} (${label(access.role ?? '')})` : 'None'}</p>
                <p><span className="text-muted-foreground">Contact:</span> {staff.contact?.name ?? 'Not linked'}</p>
                <p><span className="text-muted-foreground">Joined:</span> {staff.joined_on ? formatDate(staff.joined_on) : '—'}</p>
                <p><span className="text-muted-foreground">Ledger entries:</span> {summary.entries}</p>
              </CardContent>
            </Card>

            {canManage && (
              <Card className="sm:col-span-2">
                <CardHeader><CardTitle className="text-sm">Pay salary</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid gap-2 sm:grid-cols-4">
                    <div>
                      <label className="text-xs text-muted-foreground">Amount</label>
                      <Input type="number" min="0" step="0.01" value={payForm.data.amount} onChange={(e) => payForm.setData('amount', e.target.value)} />
                      {(payForm.errors as Record<string, string>).amount && <p className="text-xs text-red-500">{(payForm.errors as Record<string, string>).amount}</p>}
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Payment date</label>
                      <Input type="date" value={payForm.data.date} onChange={(e) => payForm.setData('date', e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Payment method</label>
                      <select className={selectClass} value={payForm.data.method} onChange={(e) => payForm.setData('method', e.target.value)}>
                        {['cash', 'card', 'transfer', 'easypaisa', 'jazzcash'].map((m) => <option key={m} value={m}>{label(m)}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Description</label>
                      <Input value={payForm.data.description} onChange={(e) => payForm.setData('description', e.target.value)} placeholder="Optional" />
                    </div>
                  </div>
                  <Button size="sm" onClick={paySalary} disabled={payForm.processing}>Pay salary</Button>
                  <p className="text-[11px] text-muted-foreground">
                    One payment updates the staff history, the Salaries expense and the cash balance exactly once.
                  </p>

                  <div>
                    <p className="text-xs font-medium">Recent salary payments</p>
                    {salaryPayments.length === 0 ? (
                      <p className="mt-1 text-xs text-muted-foreground">No salary payments yet.</p>
                    ) : (
                      <div className="mt-1 divide-y divide-border rounded-md border border-border text-xs">
                        {salaryPayments.map((payment) => (
                          <div key={payment.id} className="flex items-center justify-between gap-2 px-2 py-1.5">
                            <span className="whitespace-nowrap">{formatDate(payment.date)}</span>
                            <span className="min-w-0 flex-1 truncate text-muted-foreground">
                              {payment.method ?? 'cash'}{payment.description ? ` · ${payment.description}` : ''}
                            </span>
                            <span className="font-medium tabular-nums">{formatCurrency(payment.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {canManage && (
              <Card className="sm:col-span-2">
                <CardHeader><CardTitle className="text-sm">Salary arrangement</CardTitle></CardHeader>
                <CardContent className="flex flex-wrap items-end gap-2">
                  <div>
                    <label className="text-xs text-muted-foreground">Monthly salary</label>
                    <Input type="number" min="0" className="h-9 w-40" value={salaryForm.data.monthly_salary} onChange={(e) => salaryForm.setData('monthly_salary', e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Effective from</label>
                    <Input type="date" className="h-9 w-40" value={salaryForm.data.effective_from} onChange={(e) => salaryForm.setData('effective_from', e.target.value)} />
                  </div>
                  <Button size="sm" onClick={saveSalary} disabled={salaryForm.processing}>Update salary</Button>
                  <Button size="sm" variant="outline" onClick={() => router.visit('/staff/payroll')}>Open payroll</Button>
                  <p className="w-full text-[11px] text-muted-foreground">
                    The monthly salary is a reference for entering payments. Changing it creates no obligation, expense or payment.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* ── Ledger ── */}
      {tab === 'ledger' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Salary paid', value: summary.by_type?.salary?.paid ?? 0 },
              { label: 'Labour due', value: summary.by_type?.production?.outstanding ?? 0 },
              { label: 'Work commission due', value: summary.by_type?.commission?.outstanding ?? 0 },
              { label: 'Advances outstanding', value: summary.advance_receivable },
              { label: 'Total paid', value: totalPaid },
              { label: 'Net balance', value: summary.balance },
            ].map((card) => (
              <Card key={card.label}>
                <CardHeader className="pb-1"><CardTitle className="text-[11px] text-muted-foreground">{card.label}</CardTitle></CardHeader>
                <CardContent><p className={cn('text-lg font-semibold tabular-nums', card.label === 'Net balance' && card.value < 0 && 'text-amber-600')}>{formatCurrency(card.value)}</p></CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader><CardTitle className="text-sm">Breakdown</CardTitle></CardHeader>
            <CardContent className="p-0">
              {breakdown.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">No activity yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Type</th><th className="px-4 py-2 font-medium text-right">Earned</th><th className="px-4 py-2 font-medium text-right">Paid</th><th className="px-4 py-2 font-medium text-right">Outstanding</th>
                  </tr></thead>
                  <tbody>
                    {breakdown.map(([type, row]) => (
                      <tr key={type} className="border-b border-border/60 last:border-0">
                        <td className="px-4 py-2">{TYPE_LABELS[type] ?? label(type)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(row.earned)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(row.paid)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(Math.max(0, row.outstanding))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          {canManage && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Plus className="size-4" /> Record entry</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="text-xs text-muted-foreground">What do you want to record?</label>
                    <select className={selectClass} value={form.data.action} onChange={(e) => form.setData('action', e.target.value)}>
                      {actions.map((action) => <option key={action.value} value={action.value}>{ACTION_LABELS[action.value] ?? label(action.value)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Amount</label>
                    <Input type="number" min="0" step="0.01" value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} />
                    {error('amount') && <p className="text-xs text-red-500">{error('amount')}</p>}
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Date</label>
                    <Input type="date" value={form.data.date} onChange={(e) => form.setData('date', e.target.value)} />
                  </div>
                  {needsMethod && (
                    <div>
                      <label className="text-xs text-muted-foreground">Payment method</label>
                      <select className={selectClass} value={form.data.method} onChange={(e) => form.setData('method', e.target.value)}>
                        {['cash', 'card', 'transfer', 'easypaisa', 'jazzcash'].map((m) => <option key={m} value={m}>{label(m)}</option>)}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs text-muted-foreground">Description{needsDescription ? ' *' : ''}</label>
                  <Input
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    placeholder={needsDescription ? 'Why is this amount due? (e.g. October salary, order #12 stitching)' : 'Optional note'}
                  />
                  {error('description') && <p className="text-xs text-red-500">{error('description')}</p>}
                </div>

                <details className="text-sm">
                  <summary className="cursor-pointer text-xs text-muted-foreground">Optional details (reference, notes)</summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <Input placeholder="Reference (invoice, order, cheque...)" value={form.data.reference} onChange={(e) => form.setData('reference', e.target.value)} />
                    <Input placeholder="Notes" value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                  </div>
                </details>

                <Button onClick={submit} disabled={form.processing}>Post entry</Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm"><Wallet className="size-4" /> Statement</CardTitle>
              <div className="flex items-center gap-1.5">
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-36" />
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-36" />
                <Button variant="outline" size="sm" onClick={applyRange}>Apply</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {statement.rows.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">No entries in this period.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Date</th><th className="px-3 py-2 font-medium">Type</th><th className="px-3 py-2 font-medium">Description</th><th className="px-3 py-2 font-medium">Reference</th><th className="px-3 py-2 font-medium text-right">Debit</th><th className="px-3 py-2 font-medium text-right">Credit</th><th className="px-3 py-2 font-medium text-right">Balance</th>{canManage && <th />}
                    </tr></thead>
                    <tbody>
                      <tr className="border-b border-border/60 bg-muted/20">
                        <td className="px-3 py-2 text-xs text-muted-foreground" colSpan={6}>Opening balance</td>
                        <td className="px-3 py-2 text-right text-xs tabular-nums">{formatCurrency(statement.opening_balance)}</td>
                        {canManage && <td />}
                      </tr>
                      {statement.rows.map((row) => (
                        <tr key={row.id} className={cn('border-b border-border/60 last:border-0', row.reversal_of_id && 'text-muted-foreground')}>
                          <td className="px-3 py-2 whitespace-nowrap">{formatDate(row.date)}</td>
                          <td className="px-3 py-2"><span className="font-medium">{TYPE_LABELS[row.entry_type] ?? label(row.entry_type)}</span><span className="ml-1 text-xs text-muted-foreground">{KIND_LABELS[row.kind] ?? label(row.kind)}</span>{row.reversed_at && <span className="ml-1 text-[10px] text-amber-600">reversed</span>}</td>
                          <td className="px-3 py-2 text-xs">{row.description || '—'}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{row.reference || '—'}{row.method ? ` · ${row.method}` : ''}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-red-500">{row.direction === 'debit' ? formatCurrency(row.amount) : '—'}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-emerald-600">{row.direction === 'credit' ? formatCurrency(row.amount) : '—'}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(row.balance)}</td>
                          {canManage && (
                            <td className="px-3 py-2 text-right">
                              {!row.reversed_at && row.kind !== 'reversal' && !row.reversal_of_id && <Button variant="ghost" size="sm" onClick={() => reverse(row)}>Reverse</Button>}
                            </td>
                          )}
                        </tr>
                      ))}
                      <tr className="bg-muted/30 font-semibold">
                        <td className="px-3 py-2 text-xs" colSpan={6}>Closing balance</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(statement.closing_balance)}</td>
                        {canManage && <td />}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Attendance ── */}
      {tab === 'attendance' && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><CalendarCheck className="size-4" /> Attendance · {attendanceMonth}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {['present', 'absent', 'leave', 'half_day', 'holiday'].map((status) => (
                <div key={status} className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">{label(status)}</p>
                  <p className="text-xl font-semibold tabular-nums">{attendanceSummary[status] ?? 0}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Attendance is a record only. No salary deduction is applied automatically.</p>
            <Button variant="outline" size="sm" onClick={() => router.visit('/staff/attendance')}>Open attendance</Button>
          </CardContent>
        </Card>
      )}

      {/* ── Access ── */}
      {tab === 'access' && access && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><KeyRound className="size-4" /> Login access</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">Name:</span> {access.name}</p>
            <p><span className="text-muted-foreground">Username:</span> @{access.username}</p>
            <p><span className="text-muted-foreground">Email:</span> {access.email}</p>
            <p><span className="text-muted-foreground">Company role:</span> {access.role ? label(access.role) : '—'}</p>
            <p><span className="text-muted-foreground">Status:</span> {access.status ? label(access.status) : 'Active'}</p>
            <Button variant="outline" size="sm" onClick={() => router.visit(access.capabilities_url)}>Manage capabilities</Button>
            <p className="text-xs text-muted-foreground">Password changes and account status are managed in Settings → Login Accounts &amp; Access.</p>
          </CardContent>
        </Card>
      )}

      {/* ── Details ── */}
      {tab === 'details' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm">Details</CardTitle>
            {canManage && <Button variant="outline" size="sm" className="gap-1" onClick={() => router.visit('/staff')}><Pencil className="size-3.5" /> Edit in staff list</Button>}
          </CardHeader>
          <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="text-muted-foreground">Phone:</span> {staff.phone || '—'}</p>
            <p><span className="text-muted-foreground">Email:</span> {staff.email || '—'}</p>
            <p><span className="text-muted-foreground">Designation:</span> {staff.designation || '—'}</p>
            <p><span className="text-muted-foreground">Joined:</span> {staff.joined_on ? formatDate(staff.joined_on) : '—'}</p>
            <p><span className="text-muted-foreground">Status:</span> {label(staff.status)}</p>
            <p><span className="text-muted-foreground">Contact:</span> {staff.contact ? `${staff.contact.name} · ${staff.contact.phone}` : 'Not linked'}</p>
            <p className="sm:col-span-2"><span className="text-muted-foreground">Notes:</span> {staff.notes || '—'}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
