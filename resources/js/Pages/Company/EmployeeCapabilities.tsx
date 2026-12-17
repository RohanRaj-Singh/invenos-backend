import { Head, router, usePage } from '@inertiajs/react'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useState } from 'react'

const GROUPS: Record<string, string> = {
  sales: 'Sales',
  returns: 'Sales',
  contacts: 'Customers',
  products: 'Products & Inventory',
  inventory: 'Products & Inventory',
  purchases: 'Purchasing',
  payments: 'Finance',
  expenses: 'Finance',
  reports: 'Finance',
  employees: 'Administration',
  settings: 'Administration',
  audit: 'Administration',
  staff: 'Staff',
  commissions: 'Commissions',
  stitching: 'Stitching',
  warehouse: 'Warehouse',
  dashboard: 'General',
}

/** Never show a raw technical key: "staff.manage" → "staff · manage". */
const pretty = (cap: string) => cap.replace(/\./g, ' · ').replace(/_/g, ' ')

const LABELS: Record<string, string> = {
  'sales.view': 'View sales',
  'sales.view_own': 'View own sales',
  'sales.view_all': 'View all company sales',
  'sales.create': 'Create sales',
  'sales.delete': 'Delete sales',
  'sales.print_invoice': 'Print invoices',
  'returns.manage': 'Process returns',
  'contacts.view': 'View customers',
  'contacts.create': 'Create customers',
  'contacts.edit': 'Edit customers',
  'contacts.delete': 'Delete customers',
  'contacts.view_balance': 'View customer balances',
  'products.view': 'View products',
  'products.create': 'Create products',
  'products.edit': 'Edit products',
  'products.delete': 'Delete products',
  'products.view_cost': 'View product cost',
  'inventory.view': 'View stock',
  'inventory.adjust_stock': 'Adjust stock',
  'purchases.view': 'View purchases',
  'purchases.create': 'Create purchases',
  'purchases.delete': 'Delete purchases',
  'purchases.print': 'Print purchases',
  'purchases.view_cost': 'View purchase cost',
  'payments.view': 'View payments',
  'payments.create': 'Record payments',
  'payments.delete': 'Reverse payments',
  'expenses.view': 'View expenses',
  'expenses.create': 'Create expenses',
  'reports.view': 'View reports',
  'reports.print': 'Print reports',
  'reports.export': 'Export reports',
  'reports.view_financial': 'View financial reports',
  'employees.manage': 'Manage employees',
  'settings.view': 'View settings',
  'settings.manage': 'Manage settings',
  'commissions.view': 'View own commission',
  'commissions.manage': 'Manage commission rules',
  'commissions.payout': 'Mark commission paid',
  'staff.view': 'View staff',
  'staff.manage': 'Manage staff, attendance and payroll',
  'audit.view': 'View audit history',
}

export default function EmployeeCapabilitiesPage() {
  const { props } = usePage<any>()
  const employee = props.employee
  const catalog: string[] = props.catalog ?? []
  const profile: string[] = props.profile ?? []
  const initialOverrides: Record<string, boolean> = props.overrides ?? {}

  const initial = (cap: string) => (cap in initialOverrides ? !!initialOverrides[cap] : profile.includes(cap))
  const [state, setState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(catalog.map((cap) => [cap, initial(cap)])),
  )
  const [discount, setDiscount] = useState<string>(props.maxDiscountPct == null ? '' : String(props.maxDiscountPct))
  const [saving, setSaving] = useState(false)

  const toggle = (cap: string) => setState((prev) => ({ ...prev, [cap]: !prev[cap] }))

  const save = () => {
    const overrides: Record<string, boolean> = {}
    for (const cap of catalog) {
      if (state[cap] !== profile.includes(cap)) {
        overrides[cap] = state[cap]
      }
    }
    setSaving(true)
    router.put(`/company/employees/${employee.id}/capabilities`, {
      overrides,
      max_discount_pct: discount === '' ? null : Number(discount),
    }, { preserveScroll: true, onFinish: () => setSaving(false) })
  }

  const grouped = catalog.reduce<Record<string, string[]>>((acc, cap) => {
    const module = cap.split('.')[0]
    const group = GROUPS[module] ?? 'Other'
    acc[group] = acc[group] ?? []
    acc[group].push(cap)
    return acc
  }, {})

  return (
    <>
      <Head title={`Capabilities · ${employee.name}`} />
      <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" className="-ml-2 gap-1.5" onClick={() => router.visit('/company/employees')}>
              <ArrowLeft className="size-4" /> Back
            </Button>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">{employee.name}</h1>
              <p className="text-xs text-muted-foreground">Base role: {employee.role_label} · @{employee.username}</p>
            </div>
          </div>
          <Button onClick={save} disabled={saving} className="gap-1.5">
            <ShieldCheck className="size-4" /> {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>

        <Card>
          <CardContent className="space-y-2 p-4">
            <label className="text-sm font-medium">Discount limit</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="No limit"
                className="h-9 w-40 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <span className="text-sm text-muted-foreground">% maximum per sale</span>
            </div>
            <p className="text-xs text-muted-foreground">Leave empty for no independent limit. Enforced on the server.</p>
          </CardContent>
        </Card>

        {Object.entries(grouped).map(([group, caps]) => (
          <Card key={group}>
            <CardContent className="p-4">
              <h2 className="mb-2 text-sm font-semibold">{group}</h2>
              <div className="divide-y divide-border">
                {caps.map((cap) => {
                  const inherited = profile.includes(cap)
                  const checked = state[cap]
                  const overridden = checked !== inherited
                  return (
                    <label key={cap} className="flex cursor-pointer items-center justify-between gap-3 py-2">
                      <span className="text-sm">
                        {LABELS[cap] ?? pretty(cap)}
                        <span className="ml-2 text-xs text-muted-foreground">
                          {overridden ? 'Custom' : inherited ? 'Enabled by role' : 'Disabled by role'}
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(cap)}
                        className="size-4 rounded border-input accent-primary"
                      />
                    </label>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  )
}
