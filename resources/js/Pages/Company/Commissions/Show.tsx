import { Head, router, useForm, usePage } from '@inertiajs/react'
import { ArrowLeft, CheckCircle2, Ban, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useState } from 'react'
import CommissionTabs from './CommissionTabs'

export default function CommissionShowPage() {
  const { props } = usePage<any>()
  const calc = props.calculation
  const adjustForm = useForm({ sale_id: '', amount: '', reason: '' })
  const [method, setMethod] = useState('cash')

  const act = (path: string, data: Record<string, any> = {}) =>
    router.post(path, data, { preserveScroll: true })

  return (
    <>
      <Head title="Commission Calculation" />
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="-ml-2 gap-1.5" onClick={() => router.visit('/company/commissions')}>
              <ArrowLeft className="size-4" /> Back
            </Button>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">{calc.employee}</h1>
              <p className="text-xs text-muted-foreground">{calc.period_start} → {calc.period_end}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{calc.status}</Badge>
            {calc.status === 'draft' && (
              <Button size="sm" className="gap-1.5" onClick={() => act(`/company/commissions/${calc.id}/approve`)}>
                <CheckCircle2 className="size-4" /> Approve
              </Button>
            )}
            {calc.status === 'approved' && (
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs">
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="transfer">Transfer</option>
                <option value="easypaisa">Easypaisa</option>
                <option value="jazzcash">JazzCash</option>
              </select>
            )}
            {calc.status === 'approved' && (
              <Button size="sm" className="gap-1.5" onClick={() => act(`/company/commissions/${calc.id}/pay`, { payment_reference: `PAY-${calc.id}`, payment_method: method })}>
                Mark paid
              </Button>
            )}
            {calc.status !== 'paid' && calc.status !== 'void' && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-red-600"
                onClick={() => {
                  const reason = window.prompt('Reason for voiding this calculation')
                  if (reason?.trim()) act(`/company/commissions/${calc.id}/void`, { reason: reason.trim() })
                }}
              >
                <Ban className="size-4" /> Void
              </Button>
            )}
          </div>
        </div>

        <CommissionTabs />

        {calc.void_reason && (
          <p className="text-sm text-red-600">Voided: {calc.void_reason}</p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Metric label="Eligible base" value={calc.total_base} />
          <Metric label="Gross commission" value={calc.total_commission} />
          <Metric label="Net commission" value={calc.net_commission ?? calc.total_commission} />
          <Metric label="Pending adjustments" value={calc.pending_adjustments ?? 0} />
          <Metric label="Paid" value={calc.paid_amount ?? 0} />
          <Metric label="Remaining payable" value={Math.max(0, (calc.net_commission ?? calc.total_commission) - (calc.paid_amount ?? 0))} />
        </div>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Invoice</th>
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Base</th>
                  <th className="px-4 py-2 font-medium">Rate</th>
                  <th className="px-4 py-2 font-medium">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {calc.entries.map((entry: any) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 font-mono text-xs">{entry.invoice_number}</td>
                    <td className="px-4 py-3">{entry.sale_date}</td>
                    <td className="px-4 py-3 tabular-nums">{entry.base_amount}</td>
                    <td className="px-4 py-3">{entry.rate_type === 'percentage' ? `${entry.rate}%` : entry.rate}</td>
                    <td className="px-4 py-3 tabular-nums font-medium">{entry.commission_amount}</td>
                  </tr>
                ))}
                {calc.entries.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No entries.</td></tr>}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {calc.adjustments.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <h2 className="mb-2 text-sm font-semibold">Adjustments</h2>
              <div className="divide-y divide-border">
                {calc.adjustments.map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between py-2 text-sm">
                    <span>
                      {a.reason}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {a.settled_at ? 'settled' : a.settled_amount ? `pending · applied ${a.settled_amount}` : 'pending'}
                      </span>
                    </span>
                    <span className={(a.amount < 0 ? 'text-red-600' : 'text-emerald-600') + ' tabular-nums'}>{a.remaining ?? a.amount}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {calc.status !== 'void' && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Record an adjustment</h2>
            <form
              onSubmit={(e) => { e.preventDefault(); adjustForm.post(`/company/commissions/${calc.id}/adjust`, { preserveScroll: true, onSuccess: () => adjustForm.reset() }) }}
              className="grid grid-cols-1 gap-2 sm:grid-cols-4"
            >
              <input value={adjustForm.data.sale_id} onChange={(e) => adjustForm.setData('sale_id', e.target.value)} placeholder="Sale id (optional)" className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />
              <input value={adjustForm.data.amount} onChange={(e) => adjustForm.setData('amount', e.target.value)} placeholder="Amount (+/-)" className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />
              <input value={adjustForm.data.reason} onChange={(e) => adjustForm.setData('reason', e.target.value)} placeholder="Reason" className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />
              <Button type="submit" variant="outline" className="gap-1.5"><Plus className="size-4" /> Add</Button>
            </form>
            {Object.values(adjustForm.errors).length > 0 && <p className="text-xs text-red-500">{Object.values(adjustForm.errors)[0] as string}</p>}
          </CardContent>
        </Card>
        )}
      </div>
    </>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-3">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold tabular-nums">{value}</div>
      </CardContent>
    </Card>
  )
}
