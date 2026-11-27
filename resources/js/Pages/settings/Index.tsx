import { Head, router } from '@inertiajs/react'
import {
  Activity,
  Building2,
  HardDrive,
  Info,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/**
 * Installation-level System hub. Company settings live in each company's ERP.
 * Every destination here is gated by the platform `settings.access` /
 * `platform.admin` / `utilities.access` gates on the server.
 */
const GROUPS = [
  {
    title: 'Administration',
    items: [
      { id: 'organizations', label: 'Businesses', desc: 'Provision businesses on this installation', href: '/platform/organizations', icon: Building2, color: 'text-violet-600' },
      { id: 'companies', label: 'Companies', desc: 'All companies across every business', href: '/platform/companies', icon: Building2, color: 'text-blue-600' },
      { id: 'users', label: 'Users', desc: 'Global user directory', href: '/platform/users', icon: Users, color: 'text-emerald-600' },
      { id: 'admins', label: 'Super admins', desc: 'Platform administrators', href: '/platform/admins', icon: ShieldCheck, color: 'text-amber-600' },
    ],
  },
  {
    title: 'Maintenance',
    items: [
      { id: 'audit', label: 'Audit Log', desc: 'Installation-wide activity trail', href: '/utilities/audit-log', icon: ScrollText, color: 'text-slate-600' },
      { id: 'health', label: 'System Health', desc: 'Runtime and service status', href: '/utilities/system-health', icon: Activity, color: 'text-rose-600' },
      { id: 'backup', label: 'Backup & Restore', desc: 'Whole-installation backups', href: '/settings/backup', icon: HardDrive, color: 'text-indigo-600' },
      { id: 'about', label: 'About System', desc: 'Version, tech stack, and system information', href: '/settings/about', icon: Info, color: 'text-slate-600' },
    ],
  },
]

export default function SettingsDashboardPage() {
  return (
    <>
      <Head title="System" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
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
              Installation administration. Company settings live in each company's ERP.
            </p>
          </div>
        </div>

        {GROUPS.map((group) => (
          <section key={group.title} className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.title}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {group.items.map((item) => {
                const Icon = item.icon

                return (
                  <button key={item.id} onClick={() => router.visit(item.href)} className="w-full text-left group">
                    <Card size="sm" className="transition-all hover:shadow-md hover:border-primary/20 active:scale-[0.99] h-full">
                      <CardContent className="p-5">
                        <div className="flex items-start gap-4">
                          <div className={cn('size-10 rounded-lg flex items-center justify-center shrink-0 bg-muted group-hover:bg-primary/10 transition-colors', item.color)}>
                            <Icon className="size-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-semibold">{item.label}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
