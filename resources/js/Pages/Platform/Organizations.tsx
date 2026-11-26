import { useForm } from '@inertiajs/react'
import { Building2, Plus, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface PlatformOrganization {
  id: number
  name: string
  code: string
  legal_name: string | null
  status: 'active' | 'inactive' | 'suspended'
  companies_count: number
  members_count: number
  created_at: string | null
}

interface PlatformOrganizationsProps {
  organizations: PlatformOrganization[]
}

export default function PlatformOrganizationsPage({ organizations }: PlatformOrganizationsProps) {
  const form = useForm({
    name: '',
    code: '',
    legal_name: '',
    email: '',
    phone: '',
    address: '',
    website: '',
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/platform/organizations', {
      preserveScroll: true,
      onSuccess: () => form.reset(),
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/20 to-violet-600/5">
          <Building2 className="size-5 text-violet-600" />
        </div>
        <div>
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <ShieldCheck className="size-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">System</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Businesses</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Provision businesses on this installation. The creator becomes the first business administrator.
          </p>
        </div>
      </div>

      <Section title="Create business" description="Business codes are permanent and globally unique.">
        <Card>
          <CardContent className="p-5">
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Business name" error={form.errors.name}>
                  <Input
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    placeholder="e.g. Northstar Group"
                  />
                </Field>
                <Field label="Short code" error={form.errors.code} hint="Use a short uppercase identifier.">
                  <Input
                    value={form.data.code}
                    onChange={(event) => form.setData('code', event.target.value.toUpperCase())}
                    placeholder="e.g. NORTH"
                    className="font-mono"
                  />
                </Field>
                <Field label="Legal name" error={form.errors.legal_name}>
                  <Input
                    value={form.data.legal_name}
                    onChange={(event) => form.setData('legal_name', event.target.value)}
                    placeholder="Registered legal name"
                  />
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
                      placeholder="Business address"
                    />
                  </Field>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={form.processing} className="gap-2">
                  <Plus className="size-4" />
                  Create business
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </Section>

      <Section title="Businesses" description="All businesses on this installation.">
        <div className="space-y-3">
          {organizations.length === 0 && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No businesses yet.
              </CardContent>
            </Card>
          )}

          {organizations.map((organization) => (
            <Card key={organization.id}>
              <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold">{organization.name}</h3>
                    <Badge variant="outline" className="font-mono text-[10px]">{organization.code}</Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[10px]',
                        organization.status === 'active'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : organization.status === 'suspended'
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-amber-200 bg-amber-50 text-amber-700',
                      )}
                    >
                      {organization.status}
                    </Badge>
                  </div>
                  {organization.legal_name && (
                    <p className="mt-1 text-xs text-muted-foreground">{organization.legal_name}</p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {organization.companies_count} businesses · {organization.members_count} people
                  </p>
                </div>
                <div className="text-xs text-muted-foreground">
                  {organization.created_at ? new Date(organization.created_at).toLocaleDateString() : ''}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Section>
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
