import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/format'

interface Change {
  old: unknown
  new: unknown
}

interface LogRow {
  id: number
  user: string
  event: string
  auditable_type: string
  auditable_id: number | string | null
  description: string | null
  changes: Record<string, Change> | null
  reason: string | null
  request_id: string | null
  ip_address: string | null
  created_at: string
}

interface Props {
  logs: LogRow[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
  filters: { event: string; user_id: number | null; date_from: string; date_to: string; search: string }
  events: string[]
  users: { id: number; name: string }[]
}

const selectClass = 'h-9 rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring'

export default function CompanyAuditLog() {
  const { logs, meta, filters, events, users } = usePage().props as unknown as Props
  const [search, setSearch] = useState(filters.search || '')

  const apply = (next: Record<string, unknown>) => {
    router.get('/company/audit', {
      event: filters.event || undefined,
      user_id: filters.user_id || undefined,
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
      search: filters.search || undefined,
      ...next,
    }, { preserveState: true, preserveScroll: true })
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Audit History</h1>
          <p className="text-sm text-muted-foreground mt-1">What changed, from what to what, by whom, in this company.</p>
        </div>
        <ShieldCheck className="size-6 text-primary" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select className={selectClass} value={filters.event} onChange={(e) => apply({ event: e.target.value || undefined })}>
          <option value="">All events</option>
          {events.map((event) => <option key={event} value={event}>{event}</option>)}
        </select>
        <select className={selectClass} value={filters.user_id ?? ''} onChange={(e) => apply({ user_id: e.target.value || undefined })}>
          <option value="">All users</option>
          {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
        </select>
        <Input type="date" className="h-9 w-40" value={filters.date_from} onChange={(e) => apply({ date_from: e.target.value || undefined })} />
        <Input type="date" className="h-9 w-40" value={filters.date_to} onChange={(e) => apply({ date_to: e.target.value || undefined })} />
        <Input
          className="h-9 w-56"
          placeholder="Search description, request id, IP..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && apply({ search })}
        />
        <Button variant="outline" size="sm" onClick={() => apply({ search })}>Search</Button>
        <span className="text-xs text-muted-foreground">{meta.total} entries</span>
      </div>

      <Card>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No audit entries match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-3 py-2 font-medium">When</th>
                    <th className="px-3 py-2 font-medium">User</th>
                    <th className="px-3 py-2 font-medium">Event</th>
                    <th className="px-3 py-2 font-medium">Record</th>
                    <th className="px-3 py-2 font-medium">Changes</th>
                    <th className="px-3 py-2 font-medium">Reason / Request</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-border/60 align-top last:border-0">
                      <td className="px-3 py-2 whitespace-nowrap text-xs">{formatDate(log.created_at)}{log.created_at ? ` ${new Date(log.created_at).toLocaleTimeString()}` : ''}</td>
                      <td className="px-3 py-2">{log.user}</td>
                      <td className="px-3 py-2"><code className="rounded bg-muted px-1 py-0.5 text-[11px]">{log.event}</code></td>
                      <td className="px-3 py-2 text-xs">
                        {log.auditable_type}{log.auditable_id ? ` #${log.auditable_id}` : ''}
                        {log.description && <div className="text-muted-foreground">{log.description}</div>}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {log.changes ? (
                          <div className="space-y-0.5">
                            {Object.entries(log.changes).map(([field, change]) => (
                              <div key={field}>
                                <span className="font-medium">{field}</span>
                                <span className="text-muted-foreground">: {String(change.old ?? '∅')} → {String(change.new ?? '∅')}</span>
                              </div>
                            ))}
                          </div>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {log.reason && <div>{log.reason}</div>}
                        {log.request_id && <div className="font-mono text-[10px] text-muted-foreground" title="Request correlation id">{log.request_id.slice(0, 8)}…</div>}
                        {log.ip_address && <div className="text-[10px] text-muted-foreground">{log.ip_address}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {meta.last_page > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={meta.current_page <= 1} onClick={() => apply({ page: meta.current_page - 1 })}>Previous</Button>
          <span className="text-xs text-muted-foreground">Page {meta.current_page} of {meta.last_page}</span>
          <Button variant="outline" size="sm" disabled={meta.current_page >= meta.last_page} onClick={() => apply({ page: meta.current_page + 1 })}>Next</Button>
        </div>
      )}
    </div>
  )
}
