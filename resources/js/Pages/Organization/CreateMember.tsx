import { Head, Link, useForm } from '@inertiajs/react'
import { ArrowLeft, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

interface Option {
  value: string
  label: string
}

interface CompanyOption {
  id: number
  name: string
  code: string
}

interface CreateMemberProps {
  organization: { id: number; name: string; code: string }
  roles: Option[]
  companies: CompanyOption[]
  companyRoles: Option[]
}

interface Membership {
  id: number
  role: string
}

export default function CreateMemberPage(props: CreateMemberProps) {
  const form = useForm<{
    name: string
    email: string
    username: string
    role: string
    companies: Membership[]
  }>({
    name: '',
    email: '',
    username: '',
    role: 'member',
    companies: [],
  })

  const selectedRole = (companyId: number) =>
    form.data.companies.find((company) => company.id === companyId)?.role

  const setCompany = (companyId: number, role: string | null) => {
    form.setData(
      'companies',
      role === null
        ? form.data.companies.filter((company) => company.id !== companyId)
        : form.data.companies.some((company) => company.id === companyId)
          ? form.data.companies.map((company) => company.id === companyId ? { ...company, role } : company)
          : [...form.data.companies, { id: companyId, role }],
    )
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/organization/members', { preserveScroll: false })
  }

  return (
    <>
      <Head title="Add person" />
      <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
        <Link href="/organization/members" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Back to people
        </Link>

        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <UserPlus className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Add person</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Create an account for {props.organization.name}. A password is generated and shown once.
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="p-5">
            <form onSubmit={submit} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full name" error={form.errors.name}>
                  <Input
                    autoFocus
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    placeholder="e.g. Ali Khan"
                  />
                </Field>

                <Field label="Email" error={form.errors.email}>
                  <Input
                    type="email"
                    value={form.data.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                    placeholder="person@example.com"
                  />
                </Field>

                <Field label="Username (optional)" error={form.errors.username}>
                  <Input
                    value={form.data.username}
                    onChange={(event) => form.setData('username', event.target.value)}
                    placeholder="Generated from the email if empty"
                  />
                </Field>

                <Field label="Organization access" error={form.errors.role}>
                  <select
                    value={form.data.role}
                    onChange={(event) => form.setData('role', event.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                  >
                    {props.roles.map((role) => (
                      <option key={role.value} value={role.value}>{role.label}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="space-y-2">
                <div>
                  <h2 className="text-sm font-semibold">Business access</h2>
                  <p className="text-xs text-muted-foreground">
                    Choose every business this person can open and the role they hold in each one.
                  </p>
                </div>

                {props.companies.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                    No active businesses yet. Create a company first, then assign access.
                  </p>
                ) : (
                  <div className="divide-y divide-border rounded-lg border border-border">
                    {props.companies.map((company) => {
                      const role = selectedRole(company.id)

                      return (
                        <div key={company.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                          <label className="flex min-w-0 items-center gap-3">
                            <input
                              type="checkbox"
                              checked={role !== undefined}
                              onChange={() => setCompany(company.id, role === undefined ? 'salesman' : null)}
                              className="size-4 rounded border-input accent-primary"
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium">{company.name}</span>
                              <span className="block truncate text-xs text-muted-foreground">{company.code}</span>
                            </span>
                          </label>

                          <select
                            value={role ?? 'salesman'}
                            onChange={(event) => setCompany(company.id, event.target.value)}
                            disabled={role === undefined}
                            aria-label={`Role for ${company.name}`}
                            className="h-8 w-32 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-40"
                          >
                            {props.companyRoles.map((option) => (
                              <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                          </select>
                        </div>
                      )
                    })}
                  </div>
                )}
                {form.errors.companies && <p className="text-xs text-red-500">{form.errors.companies}</p>}
              </div>

              <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                The account is active immediately. The one-time password is not emailed and is not written to the audit log.
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => history.back()}>
                  Cancel
                </Button>
                <Button type="submit" disabled={form.processing} className="gap-2">
                  <UserPlus className="size-4" />
                  {form.processing ? 'Creating…' : 'Create account'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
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
