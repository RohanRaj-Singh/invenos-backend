import { router } from '@inertiajs/react'
import { Info, ShieldCheck } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/**
 * Installation-level settings.
 *
 * Company-operational settings (receipt, POS, inventory, sales, purchases) live
 * in the company ERP at /company/settings — they are per-company and must not be
 * duplicated here. Backup and Restore remain available to platform staff but are
 * not advertised in the UI because they operate on the whole installation.
 */
const SECTIONS = [
  { id: 'about', label: 'About System', desc: 'Version, tech stack, and system information', icon: Info, href: '/settings/about', color: 'text-slate-600' },
]

export default function SettingsDashboardPage() {

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5">
      <div className="flex items-start gap-3">
        <div className="size-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0">
          <ShieldCheck className="size-5 text-primary" />
        </div>
        <div>
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">System</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">System</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Installation-wide information. Company settings live in each company's ERP.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SECTIONS.map((s) => {
          const Icon = s.icon
          return (
            <button key={s.id} onClick={() => router.visit(s.href)} className="w-full text-left group">
              <Card size="sm" className="transition-all hover:shadow-md hover:border-primary/20 active:scale-[0.99] h-full">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className={cn('size-10 rounded-lg flex items-center justify-center shrink-0 bg-muted group-hover:bg-primary/10 transition-colors', s.color)}>
                      <Icon className="size-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold">{s.label}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{s.desc}</p>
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
}
