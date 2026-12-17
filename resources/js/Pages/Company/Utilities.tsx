import { Head, router } from '@inertiajs/react'
import { Activity, Calculator, ScrollText, Trash2, Wallet } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/features/auth/AuthContext'

interface UtilityTool {
  label: string
  description: string
  href: string
  icon: typeof Wallet
}

export default function CompanyUtilitiesPage() {
  const { user, can } = useAuth()

  const commissionTools: UtilityTool[] = []

  if (can('commissions', 'manage')) {
    commissionTools.push({
      label: 'Sales Commissions',
      description: 'Calculate, approve, pay and review sales commission history',
      href: '/company/commissions',
      icon: Calculator,
    })
  } else if (can('commissions', 'view')) {
    commissionTools.push({
      label: 'My Commission',
      description: 'Your own calculations and payouts',
      href: '/company/commissions/mine',
      icon: Wallet,
    })
  }

  const systemTools: UtilityTool[] = []

  if (user?.is_platform_admin) {
    systemTools.push(
      { label: 'Recycle Bin', description: 'Restore or permanently delete records', href: '/utilities/recycle-bin', icon: Trash2 },
      { label: 'Audit Log', description: 'Installation-wide activity trail', href: '/utilities/audit-log', icon: ScrollText },
      { label: 'System Health', description: 'Runtime and service status', href: '/utilities/system-health', icon: Activity },
    )
  }

  const groups = [
    { title: 'Commission', tools: commissionTools },
    { title: 'System', tools: systemTools },
  ].filter((group) => group.tools.length > 0)

  return (
    <>
      <Head title="Utilities" />
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Wallet className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Utilities</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Supporting tools that work alongside the company modules.
            </p>
          </div>
        </div>

        {groups.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No utilities are available for your access level.
            </CardContent>
          </Card>
        )}

        {groups.map((group) => (
          <section key={group.title} className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.title}</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {group.tools.map((tool) => {
                const Icon = tool.icon

                return (
                  <button
                    key={tool.href}
                    type="button"
                    onClick={() => router.visit(tool.href)}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-ring hover:bg-muted/40"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium">{tool.label}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{tool.description}</span>
                    </span>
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
