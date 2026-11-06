import { useForm, router } from '@inertiajs/react'
import { Building2, Check, LogIn, Mail, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

interface AcceptProps {
  token: string
  invitation: {
    email: string
    role: string
    company_role: string | null
    organization: { name: string; code: string }
    company: { name: string; code: string } | null
    expires_at: string
  }
  existingUser: boolean
  authenticatedEmail: string | null
  matchesAuthenticatedUser: boolean
}

export default function AcceptInvitationPage(props: AcceptProps) {
  const form = useForm({
    name: '',
    username: '',
    password: '',
    password_confirmation: '',
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post(`/invitations/${props.token}`, { preserveScroll: true })
  }

  const acceptAsExisting = () => {
    router.post(`/invitations/${props.token}`, {}, { preserveScroll: true })
  }

  const mismatchedUser = props.authenticatedEmail !== null && !props.matchesAuthenticatedUser

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-lg space-y-5">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Mail className="size-7" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">You are invited</h1>
          <p className="text-sm text-muted-foreground">
            Join <strong>{props.invitation.organization.name}</strong> as <strong>{props.invitation.role}</strong>.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-muted-foreground" />
                <span className="font-medium">{props.invitation.organization.name}</span>
                <span className="text-xs text-muted-foreground">({props.invitation.organization.code})</span>
              </div>
              {props.invitation.company && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Company access: {props.invitation.company.name} · {props.invitation.company_role}
                </p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Invited email: {props.invitation.email}
              </p>
            </div>

            {mismatchedUser ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                  <span>
                    You are signed in as {props.authenticatedEmail}. Sign out and sign in as
                    {props.invitation.email} to accept this invitation.
                  </span>
                </div>
                <Button variant="outline" className="w-full gap-2" onClick={() => router.post('/logout')}>
                  <LogIn className="size-4" />
                  Sign out
                </Button>
              </div>
            ) : props.existingUser && props.matchesAuthenticatedUser ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  This invitation is for your existing account. Accept to join the organization.
                </p>
                <Button className="w-full gap-2" onClick={acceptAsExisting} disabled={form.processing}>
                  <Check className="size-4" />
                  Accept as {props.invitation.email}
                </Button>
              </div>
            ) : props.existingUser ? (
              <form onSubmit={submit} className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  An account already exists for this email. Enter its password to accept the invitation.
                </p>
                <Field label="Password" error={form.errors.password}>
                  <Input
                    type="password"
                    value={form.data.password}
                    onChange={(event) => form.setData('password', event.target.value)}
                    autoComplete="current-password"
                  />
                </Field>
                <Button type="submit" className="w-full gap-2" disabled={form.processing}>
                  <LogIn className="size-4" />
                  Sign in and accept
                </Button>
              </form>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Create your account to accept this invitation.
                </p>
                <Field label="Full name" error={form.errors.name}>
                  <Input
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    placeholder="Your name"
                  />
                </Field>
                <Field label="Username" error={form.errors.username}>
                  <Input
                    value={form.data.username}
                    onChange={(event) => form.setData('username', event.target.value)}
                    placeholder="username"
                    autoComplete="username"
                  />
                </Field>
                <Field label="Password" error={form.errors.password}>
                  <Input
                    type="password"
                    value={form.data.password}
                    onChange={(event) => form.setData('password', event.target.value)}
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Confirm password" error={form.errors.password_confirmation}>
                  <Input
                    type="password"
                    value={form.data.password_confirmation}
                    onChange={(event) => form.setData('password_confirmation', event.target.value)}
                    autoComplete="new-password"
                  />
                </Field>
                <Button type="submit" className="w-full gap-2" disabled={form.processing}>
                  <Check className="size-4" />
                  Create account and accept
                </Button>
              </form>
            )}

            <p className="text-center text-[11px] text-muted-foreground">
              This invitation expires {new Date(props.invitation.expires_at).toLocaleString()}.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

AcceptInvitationPage.layout = (page: any) => page

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
