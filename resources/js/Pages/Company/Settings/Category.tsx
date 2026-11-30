import { Head, router, useForm } from '@inertiajs/react'
import { Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/AuthContext'
import SettingsShell from './SettingsShell'

interface CompanySettingsProps {
  category: 'general' | 'sales' | 'purchases' | 'inventory'
  company: { id: number; name: string; code: string }
  companySettings: {
    business: Record<string, any>
    receipt: Record<string, any>
    pos: Record<string, any>
    inventory: Record<string, any>
    sales: Record<string, any>
    purchases: Record<string, any>
    production: Record<string, any>
    accounting: Record<string, any>
  }
}

const META = {
  general: {
    title: 'General',
    description: 'Core business identity and regional preferences.',
  },
  sales: {
    title: 'Sales & POS',
    description: 'Counter defaults, receipts and how sale numbers are issued.',
  },
  purchases: {
    title: 'Purchases',
    description: 'How purchase bills are numbered and recorded.',
  },
  inventory: {
    title: 'Inventory',
    description: 'Stock behaviour and inventory defaults for this company.',
  },
} as const

export default function CompanySettingsCategoryPage({ category, company, companySettings }: CompanySettingsProps) {
  const { can } = useAuth()
  const meta = META[category]
  const canManage = can('settings', 'manage')

  const form = useForm({
    business: { ...companySettings.business },
    receipt: { ...companySettings.receipt },
    pos: { ...companySettings.pos },
    inventory: { ...companySettings.inventory },
    sales: { ...companySettings.sales },
    purchases: { ...companySettings.purchases },
    production: { ...companySettings.production },
    accounting: { ...companySettings.accounting },
  })

  const setBusiness = (key: string, value: any) =>
    form.setData('business', { ...form.data.business, [key]: value })

  const setReceipt = (key: string, value: any) =>
    form.setData('receipt', { ...form.data.receipt, [key]: value })

  const setPos = (key: string, value: any) =>
    form.setData('pos', { ...form.data.pos, [key]: value })

  const setInventory = (key: string, value: any) =>
    form.setData('inventory', { ...form.data.inventory, [key]: value })

  const setSales = (key: string, value: any) =>
    form.setData('sales', { ...form.data.sales, [key]: value })

  const setPurchases = (key: string, value: any) =>
    form.setData('purchases', { ...form.data.purchases, [key]: value })

  const setProduction = (key: string, value: any) =>
    form.setData('production', { ...form.data.production, [key]: value })

  const setAccounting = (key: string, value: any) =>
    form.setData('accounting', { ...form.data.accounting, [key]: value })

  const error = (group: 'business' | 'receipt' | 'pos' | 'inventory' | 'sales' | 'purchases' | 'accounting', key: string) =>
    (form.errors as Record<string, string>)[`${group}.${key}`]

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.put('/company/settings', { preserveScroll: true })
  }

  return (
    <SettingsShell category={category}>
      <Head title={`${meta.title} · Settings`} />

      <div>
        <h1 className="text-xl font-semibold tracking-tight">{meta.title}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{meta.description}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">Applies only to {company.name}.</p>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {category === 'general' && (
          <>
            <Section title="Business details" description="How this company appears on invoices and receipts.">
              <Card>
                <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                  <Field label="Business name" error={error('business', 'business_name')}>
                    <Input value={form.data.business.business_name ?? ''} onChange={(event) => setBusiness('business_name', event.target.value)} />
                  </Field>
                  <Field label="Phone" error={error('business', 'phone')}>
                    <Input value={form.data.business.phone ?? ''} onChange={(event) => setBusiness('phone', event.target.value)} />
                  </Field>
                  <Field label="Email" error={error('business', 'email')}>
                    <Input type="email" value={form.data.business.email ?? ''} onChange={(event) => setBusiness('email', event.target.value)} />
                  </Field>
                  <Field label="Website" error={error('business', 'website')}>
                    <Input value={form.data.business.website ?? ''} onChange={(event) => setBusiness('website', event.target.value)} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Address" error={error('business', 'address')}>
                      <textarea value={form.data.business.address ?? ''} onChange={(event) => setBusiness('address', event.target.value)} rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring" />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Short description" error={error('business', 'description')}>
                      <textarea value={form.data.business.description ?? ''} onChange={(event) => setBusiness('description', event.target.value)} rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring" />
                    </Field>
                  </div>
                </CardContent>
              </Card>
            </Section>

            <Section title="Regional preferences" description="Used across this company.">
              <Card>
                <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                  <Field label="Currency" error={error('business', 'currency')}>
                    <Input value={form.data.business.currency ?? ''} onChange={(event) => setBusiness('currency', event.target.value.toUpperCase())} placeholder="PKR" />
                  </Field>
                  <Field label="Currency symbol" error={error('business', 'currency_symbol')}>
                    <Input value={form.data.business.currency_symbol ?? ''} onChange={(event) => setBusiness('currency_symbol', event.target.value)} placeholder="Rs." />
                  </Field>
                  <Field label="Time zone" error={error('business', 'timezone')}>
                    <Input value={form.data.business.timezone ?? ''} onChange={(event) => setBusiness('timezone', event.target.value)} placeholder="Asia/Karachi" />
                  </Field>
                  <Field label="Date format" error={error('business', 'date_format')}>
                    <Input value={form.data.business.date_format ?? ''} onChange={(event) => setBusiness('date_format', event.target.value)} placeholder="YYYY-MM-DD" />
                  </Field>
                  <Field label="Time format" error={error('business', 'time_format')}>
                    <select value={form.data.business.time_format ?? '12h'} onChange={(event) => setBusiness('time_format', event.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring">
                      <option value="12h">12-hour (AM/PM)</option>
                      <option value="24h">24-hour</option>
                    </select>
                  </Field>
                </CardContent>
              </Card>
            </Section>
          </>
        )}

        {category === 'sales' && (
          <>
            <Section title="Point of sale" description="Defaults for new sales at the counter.">
              <Card>
                <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                  <Field label="Default payment method" error={error('pos', 'default_payment_method')}>
                    <select value={form.data.pos.default_payment_method ?? 'cash'} onChange={(event) => setPos('default_payment_method', event.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring">
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="transfer">Bank transfer</option>
                      <option value="easypaisa">Easypaisa</option>
                      <option value="jazzcash">JazzCash</option>
                    </select>
                  </Field>
                  <div className="flex items-end pb-2">
                    <Check label="Allow holding sales" checked={form.data.pos.enable_hold_sales !== false} onChange={(value) => setPos('enable_hold_sales', value)} />
                  </div>
                </CardContent>
              </Card>
            </Section>

            <Section title="Receipts" description="What customers see on printed bills.">
              <Card>
                <CardContent className="space-y-4 p-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Sale receipt title" error={error('receipt', 'sale_title')}>
                      <Input value={form.data.receipt.sale_title ?? ''} onChange={(event) => setReceipt('sale_title', event.target.value)} placeholder="Sale Invoice" />
                    </Field>
                    <Field label="Purchase receipt title" error={error('receipt', 'purchase_title')}>
                      <Input value={form.data.receipt.purchase_title ?? ''} onChange={(event) => setReceipt('purchase_title', event.target.value)} placeholder="Purchase Bill" />
                    </Field>
                    <Field label="Paper size" error={error('receipt', 'paper_size')}>
                      <select value={form.data.receipt.paper_size ?? 'A4'} onChange={(event) => setReceipt('paper_size', event.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring">
                        <option value="A4">A4</option>
                        <option value="A5">A5</option>
                        <option value="80mm">80mm receipt</option>
                        <option value="58mm">58mm receipt</option>
                      </select>
                    </Field>
                  </div>

                  <Field label="Header message" error={error('receipt', 'header_text')}>
                    <Input value={form.data.receipt.header_text ?? ''} onChange={(event) => setReceipt('header_text', event.target.value)} />
                  </Field>
                  <Field label="Footer message" error={error('receipt', 'footer_text')}>
                    <textarea value={form.data.receipt.footer_text ?? ''} onChange={(event) => setReceipt('footer_text', event.target.value)} rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring" />
                  </Field>
                  <Field label="Terms and conditions" error={error('receipt', 'terms_conditions')}>
                    <textarea value={form.data.receipt.terms_conditions ?? ''} onChange={(event) => setReceipt('terms_conditions', event.target.value)} rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring" />
                  </Field>

                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-3">
                    <Check label="Show business name" checked={form.data.receipt.show_business_name !== false} onChange={(value) => setReceipt('show_business_name', value)} />
                    <Check label="Show phone" checked={form.data.receipt.show_phone !== false} onChange={(value) => setReceipt('show_phone', value)} />
                    <Check label="Show address" checked={form.data.receipt.show_business_address !== false} onChange={(value) => setReceipt('show_business_address', value)} />
                  </div>
                </CardContent>
              </Card>
            </Section>

            <Section title="Sales numbering" description="Prefix used on new sale numbers.">
              <Card>
                <CardContent className="p-5">
                  <Field label="Sale number prefix" error={error('sales', 'invoice_prefix')}>
                    <Input value={form.data.sales.invoice_prefix ?? ''} onChange={(event) => setSales('invoice_prefix', event.target.value)} placeholder="INV-" />
                  </Field>
                </CardContent>
              </Card>
            </Section>
          </>
        )}

        {category === 'purchases' && (
          <Section title="Purchase numbering" description="Prefix used on new purchase numbers.">
            <Card>
              <CardContent className="p-5">
                <Field label="Purchase number prefix" error={error('purchases', 'purchase_prefix')}>
                  <Input value={form.data.purchases.purchase_prefix ?? ''} onChange={(event) => setPurchases('purchase_prefix', event.target.value)} placeholder="PUR-" />
                </Field>
              </CardContent>
            </Card>
          </Section>
        )}

        {category === 'inventory' && (
          <>
            <Section title="Stock preferences" description="How stock is handled for this company.">
              <Card>
                <CardContent className="p-5">
                  <Check label="Allow stock to go below zero" checked={form.data.inventory.allow_negative_stock === true} onChange={(value) => setInventory('allow_negative_stock', value)} />
                </CardContent>
              </Card>
            </Section>

            <Section title="Returns & accounting" description="How returned goods affect cost of goods sold.">
              <Card>
                <CardContent className="space-y-2 p-5">
                  <Field label="Non-restocking return COGS" error={error('accounting', 'non_restocking_return_cogs')}>
                    <select
                      value={form.data.accounting.non_restocking_return_cogs ?? 'retain'}
                      onChange={(event) => setAccounting('non_restocking_return_cogs', event.target.value)}
                      className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                    >
                      <option value="retain">Retain original COGS</option>
                      <option value="reverse">Reverse original COGS</option>
                    </select>
                  </Field>
                  <p className="text-xs text-muted-foreground">
                    Saleable returns always reverse their original sale cost. Non-restocking or damaged returns can retain that cost or reverse it. The policy is snapshotted on each completed return, so changing it does not rewrite history.
                  </p>
                  <Field label="Positive stock adjustment valuation" error={error('accounting', 'positive_adjustment_valuation')}>
                    <select
                      value={form.data.accounting.positive_adjustment_valuation ?? 'average'}
                      onChange={(event) => setAccounting('positive_adjustment_valuation', event.target.value)}
                      className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                    >
                      <option value="average">Inherit current average cost</option>
                      <option value="enter_cost">Require operator-entered cost</option>
                      <option value="uncosted">Keep quantity uncosted</option>
                    </select>
                  </Field>
                  <p className="text-xs text-muted-foreground">
                    For positive adjustments, inherit the existing average, require an acquisition cost, or leave the added quantity pending valuation. Negative adjustments are unchanged.
                  </p>
                </CardContent>
              </Card>
            </Section>

            <Section title="Production & costing" description="How completed production entries affect product pricing.">
              <Card>
                <CardContent className="space-y-2 p-5">
                  <Check
                    label="Automatically update purchase price from production cost"
                    checked={form.data.production.update_purchase_price_from_cost === true}
                    onChange={(value) => setProduction('update_purchase_price_from_cost', value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    When a production entry is successfully posted, set the product purchase price to the calculated cost per stock unit. Disabling this preserves the existing purchase price.
                  </p>
                </CardContent>
              </Card>
            </Section>
          </>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => router.visit('/company/settings')}>
            Cancel
          </Button>
          {canManage && (
            <Button type="submit" disabled={form.processing} className="gap-2">
              <Save className="size-4" />
              Save changes
            </Button>
          )}
        </div>
      </form>
    </SettingsShell>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 rounded border-input accent-primary" />
      {label}
    </label>
  )
}
