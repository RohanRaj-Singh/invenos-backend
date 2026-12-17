import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { CalendarCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

interface Row {
  staff_profile_id: number
  display_name: string
  category: string
  relationship: string
  status: string | null
  check_in: string | null
  check_out: string | null
  notes: string | null
}

interface Props {
  date: string
  rows: Row[]
  statuses: string[]
  canManage: boolean
}

const label = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
const selectClass = 'h-9 rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring'

export default function StaffAttendance() {
  const { date, rows, statuses, canManage } = usePage().props as unknown as Props
  const [day, setDay] = useState(date)
  const [entries, setEntries] = useState<Record<number, { status: string; check_in: string; check_out: string; notes: string }>>(
    () => Object.fromEntries(rows.map((row) => [
      row.staff_profile_id,
      {
        status: row.status || '',
        check_in: (row.check_in || '').slice(0, 5),
        check_out: (row.check_out || '').slice(0, 5),
        notes: row.notes || '',
      },
    ])),
  )

  const setEntry = (id: number, key: 'status' | 'check_in' | 'check_out' | 'notes', value: string) => {
    setEntries((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }))
  }

  const markAllPresent = () => {
    setEntries((prev) => Object.fromEntries(Object.entries(prev).map(([id, entry]) => [id, { ...entry, status: 'present' }])))
  }

  const save = () => {
    const payload = Object.entries(entries)
      .filter(([, entry]) => entry.status !== '')
      .map(([id, entry]) => ({
        staff_profile_id: Number(id),
        status: entry.status,
        check_in: entry.check_in || null,
        check_out: entry.check_out || null,
        notes: entry.notes || null,
      }))

    router.post('/staff/attendance', { date: day, entries: payload }, { preserveScroll: true })
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Attendance</h1>
          <p className="text-sm text-muted-foreground mt-1">One record per person per day. No deductions are applied automatically.</p>
        </div>
        <CalendarCheck className="size-6 text-primary" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="h-9 w-40" />
        <Button variant="outline" size="sm" onClick={() => router.get('/staff/attendance', { date: day }, { preserveState: true })}>Load day</Button>
        {canManage && <Button variant="outline" size="sm" onClick={markAllPresent}>Mark all present</Button>}
        {canManage && <Button size="sm" onClick={save}>Save attendance</Button>}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Staff on {day}</CardTitle></CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No active staff. Add staff members first.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Staff</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Check in</th>
                    <th className="px-4 py-2 font-medium">Check out</th>
                    <th className="px-4 py-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const entry = entries[row.staff_profile_id]
                    return (
                      <tr key={row.staff_profile_id} className="border-b border-border/60 last:border-0">
                        <td className="px-4 py-2">
                          <div className="font-medium">{row.display_name}</div>
                          <div className="text-xs text-muted-foreground">{label(row.category)} · {label(row.relationship)}</div>
                        </td>
                        <td className="px-4 py-2">
                          <select
                            className={selectClass}
                            value={entry?.status || ''}
                            disabled={!canManage}
                            onChange={(e) => setEntry(row.staff_profile_id, 'status', e.target.value)}
                          >
                            <option value="">Not marked</option>
                            {statuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-2">
                          <Input type="time" className="h-9 w-28" disabled={!canManage} value={entry?.check_in || ''} onChange={(e) => setEntry(row.staff_profile_id, 'check_in', e.target.value)} />
                        </td>
                        <td className="px-4 py-2">
                          <Input type="time" className="h-9 w-28" disabled={!canManage} value={entry?.check_out || ''} onChange={(e) => setEntry(row.staff_profile_id, 'check_out', e.target.value)} />
                        </td>
                        <td className="px-4 py-2">
                          <Input className="h-9" disabled={!canManage} value={entry?.notes || ''} onChange={(e) => setEntry(row.staff_profile_id, 'notes', e.target.value)} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
