import { useForm, usePage, router } from '@inertiajs/react'
import { Copy, Mail, Plus, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface InvitationRow {
  id: number
  email: string
  role: string
  company: { id: number; name: string; code: string } | null
  company_role: string | null
  status: 'pending' | 'accepted' | 'expired' | 'revoked'
  expires_at: string
  sent_at: string | null
  accepted_at: string | null
  revoked_at: string | null
  invited_by: string | null
  accepted_by: string | null
  created_at: string
}

interface Option {
  value: string
  label: string
}

interface InvitationsProps {
  organization: { id: number; name: string; code: string }
  invitations: InvitationRow[]
  companies: Array<{ id: number; name: string; code: string }>
  roles: Option[]
  companyRoles: Option[]
}

const roleLabel = (value: string) => {
  if (value === 'owner') return 'Owner'
  if (value === 'admin') return 'Group admin'
  if (value === 'member') return 'Team member'

  return value
}

const businessRoleLabel = (value: string | null) => {
  if (value === 'admin') return 'Administrator'
  if (value === 'manager') return 'Manager'
  if (value === 'cashier') return 'Cashier'

  return value ?? 'Team member'
}

const statusLabel = (status: InvitationRow['status']) => {
  if (status === 'pending') return 'Pending'
  if (status === 'accepted') return 'Accepted'
  if (status === 'expired') return 'Expired'
  if (status === 'revoked') return 'Revoked'

  return status
}

export default function OrganizationInvitationsPage(props: InvitationsProps) {
  const { props: pageProps } = usePage()
  const invitationUrl = (pageProps as any).flash?.invitation_url as string | undefined

  const form = useForm({
    email: '',
    role: 'member',
    company_id: '',
    company_role: '',
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/organization/invitations', {
      preserveScroll: true,
      onSuccess: () => form.reset('email', 'company_id', 'company_role'),
    })
  }

  const revoke = (invitation: InvitationRow) => {
    if (!window.confirm(`Revoke the invitation for ${invitation.email}?`)) return
    router.post(`/organization/invitations/${invitation.id}/revoke`, {}, { preserveScroll: true })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-600/10">
          <Mail className="size-5 text-teal-600" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Invite People</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Invite someone to {props.organization.name} and choose what they can access.
          </p>
        </div>
      </div>

      {invitationUrl && (
        <Card className="border-emerald-200 bg-emerald-50/60">
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-800">
              <Copy className="size-4" />
              Invitation link
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={invitationUrl}
                className="h-9 flex-1 rounded-lg border border-emerald-200 bg-white px-3 text-xs text-emerald-900"
              />
              <Button
                type="button"
                variant="outline"
                className="border-emerald-200 bg-white text-emerald-800"
                onClick={() => navigator.clipboard?.writeText(invitationUrl)}
              >
                Copy link
              </Button>
            </div>
            <p className="text-xs text-emerald-700">
              If email delivery is unavailable, share this link directly.
            </p>
          </CardContent>
        </Card>
      )}

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold">Invite someone</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            The invitation expires after seven days.
          </p>
        </div>

        <Card>
          <CardContent className="p-5">
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Email" error={form.errors.email}>
                  <Input
                    type="email"
                    value={form.data.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                    placeholder="person@example.com"
                  />
                </Field>

                <Field label="Access level" error={form.errors.role}>
                  <select
                    value={form.data.role}
                    onChange={(event) => form.setData('role', event.target.value)}
                    className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                  >
                    {props.roles.map((role) => (
                      <option key={role.value} value={role.value}>{roleLabel(role.value)}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Business access (optional)" error={form.errors.company_id}>
                  <select
                    value={form.data.company_id}
                    onChange={(event) => {
                      form.setData('company_id', event.target.value)
                      if (!event.target.value) form.setData('company_role', '')
                    }}
                    className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                  >
                    <option value="">No business access</option>
                    {props.companies.map((company) => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Business role" error={form.errors.company_role}>
                  <select
                    value={form.data.company_role}
                    onChange={(event) => form.setData('company_role', event.target.value)}
                    disabled={!form.data.company_id}
                    className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring disabled:opacity-40"
                  >
                    <option value="">Select business role</option>
                    {props.companyRoles.map((role) => (
                      <option key={role.value} value={role.value}>
                        {businessRoleLabel(role.value)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={form.processing} className="gap-2">
                  <Plus className="size-4" />
                  Send invitation
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold">Invitations</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pending and recent invitations.
          </p>
        </div>

        {props.invitations.length === 0 ? (
          <Card>
            <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
              No invitations yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {props.invitations.map((invitation) => (
              <Card key={invitation.id} size="sm">
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium">{invitation.email}</p>
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px]',
                            invitation.status === 'pending' && 'border-amber-200 bg-amber-50 text-amber-700',
                            invitation.status === 'accepted' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
                            invitation.status === 'expired' && 'border-slate-200 bg-slate-50 text-slate-600',
                            invitation.status === 'revoked' && 'border-red-200 bg-red-50 text-red-700',
                          )}
                        >
                          {statusLabel(invitation.status)}
                        </Badge>
                      </div>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Access: {roleLabel(invitation.role)}
                        {invitation.company && ` · ${invitation.company.name} · ${businessRoleLabel(invitation.company_role)}`}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Expires {new Date(invitation.expires_at).toLocaleString()}
                        {invitation.invited_by && ` · Invited by ${invitation.invited_by}`}
                      </p>
                    </div>

                    {invitation.accepted_at === null && invitation.revoked_at === null && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => revoke(invitation)}
                        className="gap-1.5 text-red-600"
                      >
                        <X className="size-3.5" />
                        Revoke
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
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
