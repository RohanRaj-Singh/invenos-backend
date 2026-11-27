import { Head, Link, router, usePage } from '@inertiajs/react'
import axios from 'axios'
import { Calculator, Save } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useEffect, useState } from 'react'
import CommissionTabs from './CommissionTabs'

interface PreviewRow {
  sale_id: number
  invoice_number: string
  date: string
  gross: number
  returns: number
  base: number
  rate_type: string | null
  rate: number | null
  commission: number
  eligible: boolean
  reason: string | null
}

const toDateInput = (date: Date) => date.toISOString().slice(0, 10)

export default function CommissionCalculatorPage() {
  const { props } = usePage<any>()
  const employees = props.employees ?? []
  const rules = props.rules ?? []
  const commissionEnabled = props.commission_enabled !== false

  const today = new Date()
  const [userId, setUserId] = useState('')
  const [start, setStart] = useState(toDateInput(new Date(today.getFullYear(), today.getMonth(), 1)))
  const [end, setEnd] = useState(toDateInput(today))
  const [preview, setPreview] = useState<{ rows: PreviewRow[]; total_base: number; total_commission: number; excluded: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const invalidRange = start !== '' && end !== '' && start > end
  const eligibleCount = preview ? preview.rows.filter((row) => row.eligible).length : 0
  const noRule = preview !== null && preview.rows.length > 0 && eligibleCount === 0

  const runPreview = async () => {
    setError(null)

    if (!userId) { setError('Select an employee.'); return }
    if (!start || !end) { setError('Select both start and end dates.'); return }
    if (invalidRange) { setError('The start date must be on or before the end date.'); return }

    setLoading(true)
    try {
      const { data } = await axios.post('/company/commissions/preview', { user_id: userId, start, end })
      setPreview(data)
    } catch (e: any) {
      setError(e?.response?.data?.message || Object.values(e?.response?.data?.errors ?? {})[0] || 'Could not preview commission.')
      setPreview(null)
    } finally {
      setLoading(false)
    }
  }

  const selectedRules = rules.filter((rule: any) =>
    String(rule.user_id) === String(userId)
    && rule.is_active
    && rule.starts_on <= end
    && (!rule.ends_on || rule.ends_on >= start),
  )

  useEffect(() => {
    if (!userId || !start || !end || invalidRange) return
    void runPreview()
    // Preview is intentionally read-only; changing the selection never persists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, start, end])

  const save = () => {
    if (invalidRange || !preview || preview.total_commission <= 0) return
    router.post('/company/commissions', { user_id: userId, start, end })
  }

  return (
    <>
      <Head title="Commission Calculator" />
      <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Commission Calculator</h1>
          <p className="text-sm text-muted-foreground">Preview eligible sales, then save a reproducible calculation.</p>
        </div>

        <CommissionTabs />

        {!commissionEnabled && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            Commission tracking is disabled for this company. No sales are eligible.
          </div>
        )}

        {userId && (
          <Card>
            <CardContent className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">Applicable rule</h2>
                <Link href="/company/commission-rules" className="text-xs font-medium text-primary underline underline-offset-2">
                  Manage Commission Rules
                </Link>
              </div>
              {selectedRules.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedRules.map((rule: any) => (
                    <div key={rule.id} className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs">
                      <span className="font-medium">
                        {rule.rate_type === 'percentage' ? `${rule.rate}%` : `${rule.rate} fixed`}
                      </span>
                      <span className="ml-2 text-muted-foreground">{rule.starts_on} → {rule.ends_on ?? 'open'}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  No commission rule applies to this employee for the selected period.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium">Employee</label>
              <select value={userId} onChange={(e) => { setUserId(e.target.value); setPreview(null) }} className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm">
                <option value="">Select…</option>
                {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">From</label>
              <input
                type="date"
                value={start}
                max={end || undefined}
                onClick={(event) => {
                  try { (event.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.() } catch { /* native fallback */ }
                }}
                onChange={(e) => { setStart(e.target.value); setPreview(null) }}
                className={`h-9 rounded-lg border bg-background px-2.5 text-sm ${invalidRange ? 'border-red-400' : 'border-input'}`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">To</label>
              <input
                type="date"
                value={end}
                min={start || undefined}
                onClick={(event) => {
                  try { (event.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.() } catch { /* native fallback */ }
                }}
                onChange={(e) => { setEnd(e.target.value); setPreview(null) }}
                className={`h-9 rounded-lg border bg-background px-2.5 text-sm ${invalidRange ? 'border-red-400' : 'border-input'}`}
              />
            </div>
            <Button onClick={runPreview} disabled={!userId || !start || !end || loading || invalidRange} className="gap-1.5">
              <Calculator className="size-4" /> {loading ? 'Calculating…' : 'Refresh preview'}
            </Button>
            <Button variant="outline" onClick={save} disabled={!preview || invalidRange || preview.total_commission <= 0} className="gap-1.5">
              <Save className="size-4" /> Finalize calculation
            </Button>
          </CardContent>
        </Card>

        {invalidRange && <p className="text-sm text-red-500">The start date must be on or before the end date.</p>}
        {error && <p className="text-sm text-red-500">{error}</p>}

        {employees.length === 0 && (
          <p className="text-sm text-muted-foreground">This company has no active employees. Add an employee before calculating commission.</p>
        )}

        {noRule && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            No commission rule applies to these sales. Configure a rule for this employee and period before saving a calculation.
          </div>
        )}

        {preview && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Eligible base" value={preview.total_base} />
              <Stat label="Commission" value={preview.total_commission} />
              <Stat label="Excluded sales" value={preview.excluded} />
              <Stat label="Eligible rows" value={eligibleCount} />
            </div>

            <Card>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full text-sm">
                  <thead className="border-b border-border text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 font-medium">Invoice</th>
                      <th className="px-4 py-2 font-medium">Date</th>
                      <th className="px-4 py-2 font-medium">Gross</th>
                      <th className="px-4 py-2 font-medium">Returns</th>
                      <th className="px-4 py-2 font-medium">Base</th>
                      <th className="px-4 py-2 font-medium">Rate</th>
                      <th className="px-4 py-2 font-medium">Commission</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {preview.rows.map((row) => (
                      <tr key={row.sale_id} className={!row.eligible ? 'opacity-60' : ''}>
                        <td className="px-4 py-3 font-mono text-xs">{row.invoice_number}</td>
                        <td className="px-4 py-3">{row.date}</td>
                        <td className="px-4 py-3 tabular-nums">{row.gross}</td>
                        <td className="px-4 py-3 tabular-nums">{row.returns}</td>
                        <td className="px-4 py-3 tabular-nums">{row.base}</td>
                        <td className="px-4 py-3">{row.rate_type === 'percentage' ? `${row.rate}%` : row.rate ?? '—'}</td>
                        <td className="px-4 py-3 tabular-nums font-medium">{row.commission}</td>
                        <td className="px-4 py-3">
                          {row.eligible ? <Badge variant="outline">Eligible</Badge> : <span className="text-xs text-muted-foreground">{row.reason}</span>}
                        </td>
                      </tr>
                    ))}
                    {preview.rows.length === 0 && (
                      <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">No sales for this employee in the selected period.</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-3">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold tabular-nums">{value}</div>
      </CardContent>
    </Card>
  )
}
