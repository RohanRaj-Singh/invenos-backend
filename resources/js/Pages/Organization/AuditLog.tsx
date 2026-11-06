import { router } from '@inertiajs/react'
import { Activity, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface AuditEntry {
  id: number
  user: string
  event: string
  auditable_type: string
  auditable_id: number | null
  description: string
  reason: string | null
  ip_address: string | null
  created_at: string
}

interface OrganizationAuditProps {
  organization: { id: number; name: string; code: string }
  logs: AuditEntry[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
}

export default function OrganizationAuditPage({ organization, logs, meta }: OrganizationAuditProps) {
  const changePage = (page: number) => {
    router.get('/organization/audit', { page }, { preserveScroll: true, preserveState: true })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-600/10">
          <Activity className="size-5 text-slate-600" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Activity History</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Recent changes in {organization.name}.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <Activity className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {logs.map((entry) => (
                <div key={entry.id} className="flex gap-3 p-4">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                    <Activity className="size-3.5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{entry.description || 'Activity recorded'}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{entry.user}</span>
                      <span>{new Date(entry.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {meta.total} {meta.total === 1 ? 'activity' : 'activities'} · Page {meta.current_page} of {meta.last_page}
        </p>

        {meta.last_page > 1 && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page <= 1}
              onClick={() => changePage(meta.current_page - 1)}
              className="gap-1.5"
            >
              <ChevronLeft className="size-3.5" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => changePage(meta.current_page + 1)}
              className="gap-1.5"
            >
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
