import { router } from '@inertiajs/react'
import { BarChart3 } from 'lucide-react'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/AuthContext'
import {
  REPORT_CATALOG,
  REPORT_GROUP_COLORS,
  REPORT_GROUP_LABELS,
  REPORT_GROUP_ORDER,
} from '@/features/reporting/report-catalog'

export default function ReportsLanding() {
  const { can } = useAuth()
  // The shared frontend permission map exposes the legacy camelCase key.
  const canViewFinancial = can('reports', 'viewFinancial')

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="size-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0">
          <BarChart3 className="size-6 text-primary" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground mt-1">Business intelligence and performance analysis</p>
        </div>
      </div>

      {/* Category sections, driven by the same catalog as the sidebar. */}
      {REPORT_GROUP_ORDER.map((group) => {
        const reports = REPORT_CATALOG.filter(
          (report) => report.group === group && (canViewFinancial || !report.financial),
        )
        if (reports.length === 0) return null

        return (
          <div key={group}>
            <div className="flex items-center gap-2 mb-4">
              <div className={cn('text-xs font-semibold uppercase tracking-wider', REPORT_GROUP_COLORS[group])}>
                {REPORT_GROUP_LABELS[group]}
              </div>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {reports.map((report) => {
                const Icon = report.icon
                return (
                  <button
                    key={report.key}
                    onClick={() => router.visit(report.href)}
                    className="w-full text-left group"
                  >
                    <Card size="sm" className="transition-all hover:shadow-md hover:border-primary/20 active:scale-[0.99] h-full">
                      <CardContent className="p-5">
                        <div className="flex items-start gap-4">
                          <div className={cn('size-10 rounded-lg flex items-center justify-center shrink-0 bg-muted group-hover:bg-primary/10 transition-colors', REPORT_GROUP_COLORS[group])}>
                            <Icon className="size-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-sm font-semibold">{report.label}</CardTitle>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{report.description}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
