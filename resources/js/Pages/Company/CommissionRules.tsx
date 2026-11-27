import { Head, router, useForm, usePage } from '@inertiajs/react'
import { Plus, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import SettingsShell from '@/Pages/Company/Settings/SettingsShell'

export default function CommissionRulesPage() {
  const { props } = usePage<any>()
  const employees = props.employees ?? []
  const rules = props.rules ?? []
  const form = useForm({ user_id: '', rate_type: 'percentage', rate: '', starts_on: '', ends_on: '' })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/company/commission-rules', { preserveScroll: true, onSuccess: () => form.reset() })
  }

  return (
    <>
      <Head title="Commission Rules" />
      <SettingsShell category="commissions">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Commission Rules</h1>
          <p className="text-sm text-muted-foreground">Date-effective rates per employee. Rules never overlap.</p>
        </div>

        <Card>
          <CardContent className="space-y-3 p-4">
            <form onSubmit={submit} className="grid grid-cols-1 gap-2 sm:grid-cols-6">
              <select value={form.data.user_id} onChange={(e) => form.setData('user_id', e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm sm:col-span-2">
                <option value="">Employee…</option>
                {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
              <select value={form.data.rate_type} onChange={(e) => form.setData('rate_type', e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm">
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed</option>
              </select>
              <input type="number" step="0.01" min="0" value={form.data.rate} onChange={(e) => form.setData('rate', e.target.value)} placeholder="Rate" className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />
              <input type="date" value={form.data.starts_on} onClick={(event) => { try { (event.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.() } catch { /* native fallback */ } }} onChange={(e) => form.setData('starts_on', e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />
              <input type="date" value={form.data.ends_on} onClick={(event) => { try { (event.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.() } catch { /* native fallback */ } }} onChange={(e) => form.setData('ends_on', e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />
              <div className="sm:col-span-6">
                <Button type="submit" disabled={form.processing} className="gap-1.5"><Plus className="size-4" /> Add rule</Button>
              </div>
            </form>
            {Object.values(form.errors).length > 0 && (
              <p className="text-xs text-red-500">{Object.values(form.errors)[0] as string}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Employee</th>
                  <th className="px-4 py-2 font-medium">Type</th>
                  <th className="px-4 py-2 font-medium">Rate</th>
                  <th className="px-4 py-2 font-medium">Effective</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rules.map((rule: any) => (
                  <tr key={rule.id}>
                    <td className="px-4 py-3 font-medium">{rule.employee}</td>
                    <td className="px-4 py-3 capitalize">{rule.rate_type}</td>
                    <td className="px-4 py-3">{rule.rate_type === 'percentage' ? `${rule.rate}%` : rule.rate}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{rule.starts_on} → {rule.ends_on ?? 'open'}</td>
                    <td className="px-4 py-3"><Badge variant="outline">{rule.is_active ? 'Active' : 'Inactive'}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      {rule.is_active && (
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => router.post(`/company/commission-rules/${rule.id}/end`, {}, { preserveScroll: true })}>
                          <X className="size-3.5" /> End
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {rules.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No rules yet.</td></tr>}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
      </SettingsShell>
    </>
  )
}
