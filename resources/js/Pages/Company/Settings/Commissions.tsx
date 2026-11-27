import { Head, Link, useForm } from '@inertiajs/react'
import { ArrowRight, Calculator, Percent } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import SettingsShell from './SettingsShell'

export default function CommissionSettingsCategoryPage({ commission }: { commission: Record<string, any> }) {
  const form = useForm({
    enabled: commission.enabled ?? true,
    approval_required: commission.approval_required ?? true,
  })

  return (
    <SettingsShell category="commissions">
      <Head title="Commissions · Settings" />

      <div>
        <h1 className="text-xl font-semibold tracking-tight">Commissions</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Configure how employee commission is enabled, approved and calculated. Calculations and payouts stay in Utilities.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-5">
          <h2 className="text-base font-semibold">Behaviour</h2>
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">
              Enable commission tracking
              <span className="block text-xs text-muted-foreground">When disabled, no sales are eligible for commission.</span>
            </span>
            <input type="checkbox" checked={form.data.enabled} onChange={(event) => form.setData('enabled', event.target.checked)} className="size-4 accent-primary" />
          </label>
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">
              Require approval before payment
              <span className="block text-xs text-muted-foreground">Calculations move draft → approved → paid.</span>
            </span>
            <input type="checkbox" checked={form.data.approval_required} onChange={(event) => form.setData('approval_required', event.target.checked)} className="size-4 accent-primary" />
          </label>
          <div className="flex justify-end">
            <Button onClick={() => form.put('/company/commission-settings', { preserveScroll: true })} disabled={form.processing}>
              Save settings
            </Button>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">Rules</h2>
        <Link
          href="/company/commission-rules"
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-ring hover:bg-muted/40"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Percent className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Sales Commission Rules</span>
            <span className="block text-xs text-muted-foreground">Percentage or fixed rates with effective dates.</span>
          </span>
          <ArrowRight className="size-4 text-muted-foreground" />
        </Link>

        <Link
          href="/company/commissions"
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-ring hover:bg-muted/40"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Calculator className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Commission workspace</span>
            <span className="block text-xs text-muted-foreground">Calculate, approve, pay and review commission history.</span>
          </span>
          <ArrowRight className="size-4 text-muted-foreground" />
        </Link>
      </section>
    </SettingsShell>
  )
}
