import { useForm } from '@inertiajs/react'
import { Building2, Save, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

interface OrganizationPayload {
  id: number
  name: string
  code: string
  legal_name: string | null
  email: string | null
  phone: string | null
  address: string | null
  website: string | null
  status: 'active' | 'inactive' | 'suspended'
  created_at: string | null
}

interface OrganizationSettings {
  currency: string
  timezone: string
  date_format: string
}

interface OverviewProps {
  organization: OrganizationPayload
  settings: OrganizationSettings
  statuses: Array<'active' | 'inactive' | 'suspended'>
  companies_count: number
  members_count: number
}

export default function OrganizationOverviewPage({ organization, settings, statuses }: OverviewProps) {
  const form = useForm({
    name: organization.name,
    legal_name: organization.legal_name ?? '',
    email: organization.email ?? '',
    phone: organization.phone ?? '',
    address: organization.address ?? '',
    website: organization.website ?? '',
    status: organization.status,
    settings: {
      currency: settings.currency,
      timezone: settings.timezone,
      date_format: settings.date_format,
    },
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.put('/organization', { preserveScroll: true })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10">
            <Building2 className="size-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Business Group</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Manage the details for {organization.name}.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <Section title="Group details" description="Your business group's name and contact information.">
          <Card>
            <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label="Business group name" error={form.errors.name}>
                <Input
                  value={form.data.name}
                  onChange={(event) => form.setData('name', event.target.value)}
                  aria-invalid={!!form.errors.name}
                />
              </Field>

              <Field label="Short code" hint="This short code is permanent and unique.">
                <Input value={organization.code} disabled className="font-mono" />
              </Field>

              <Field label="Legal name" error={form.errors.legal_name}>
                <Input
                  value={form.data.legal_name}
                  onChange={(event) => form.setData('legal_name', event.target.value)}
                  placeholder="Registered legal name"
                />
              </Field>

              <Field label="Availability" error={form.errors.status}>
                <select
                  value={form.data.status}
                  onChange={(event) => form.setData('status', event.target.value as OverviewProps['organization']['status'])}
                  className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Email" error={form.errors.email}>
                <Input
                  type="email"
                  value={form.data.email}
                  onChange={(event) => form.setData('email', event.target.value)}
                  placeholder="group@example.com"
                />
              </Field>

              <Field label="Phone" error={form.errors.phone}>
                <Input
                  value={form.data.phone}
                  onChange={(event) => form.setData('phone', event.target.value)}
                  placeholder="+92 3XX XXXXXXX"
                />
              </Field>

              <Field label="Website" error={form.errors.website}>
                <Input
                  value={form.data.website}
                  onChange={(event) => form.setData('website', event.target.value)}
                  placeholder="https://example.com"
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Address" error={form.errors.address}>
                  <textarea
                    value={form.data.address}
                    onChange={(event) => form.setData('address', event.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
                    placeholder="Business group address"
                  />
                </Field>
              </div>
            </CardContent>
          </Card>
        </Section>

        <Section title="Defaults" description="Default preferences for this business group.">
          <Card>
            <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
              <Field label="Currency" error={form.errors['settings.currency']}>
                <Input
                  value={form.data.settings.currency}
                  onChange={(event) => form.setData('settings', { ...form.data.settings, currency: event.target.value })}
                  placeholder="PKR"
                />
              </Field>

              <Field label="Timezone" error={form.errors['settings.timezone']}>
                <Input
                  value={form.data.settings.timezone}
                  onChange={(event) => form.setData('settings', { ...form.data.settings, timezone: event.target.value })}
                  placeholder="Asia/Karachi"
                />
              </Field>

              <Field label="Date format" error={form.errors['settings.date_format']}>
                <Input
                  value={form.data.settings.date_format}
                  onChange={(event) => form.setData('settings', { ...form.data.settings, date_format: event.target.value })}
                  placeholder="YYYY-MM-DD"
                />
              </Field>
            </CardContent>
          </Card>
        </Section>

        {form.data.status !== 'active' && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            <span>
              Changing availability can remove access for people in this business group and its businesses.
              You cannot do this when it is your only managed business group.
            </span>
          </div>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={form.processing} className="gap-2">
            <Save className="size-4" />
            Save changes
          </Button>
        </div>
      </form>
    </div>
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

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
