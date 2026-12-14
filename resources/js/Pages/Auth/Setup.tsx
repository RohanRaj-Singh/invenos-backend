import { Head, useForm } from '@inertiajs/react'
import { Building2, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

interface SetupForm {
  business_name: string
  business_code: string
  name: string
  email: string
  username: string
  password: string
  password_confirmation: string
}

export default function SetupPage() {
  const form = useForm<SetupForm>({
    business_name: '',
    business_code: '',
    name: '',
    email: '',
    username: '',
    password: '',
    password_confirmation: '',
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/setup')
  }

  return (
    <>
      <Head title="Set up Invenos" />
      <div className="min-h-screen bg-gray-50 dark:bg-background px-4 py-10">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
              <Building2 className="size-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Welcome to Invenos</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Create your business and the first owner account. This screen disappears once the first account exists.
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building2 className="size-4" /> Business
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Business name" error={form.errors.business_name}>
                  <Input
                    autoFocus
                    value={form.data.business_name}
                    onChange={(event) => form.setData('business_name', event.target.value)}
                    placeholder="e.g. Invenos Retail"
                  />
                </Field>

                <Field label="Business code" error={form.errors.business_code}>
                  <Input
                    value={form.data.business_code}
                    onChange={(event) => form.setData('business_code', event.target.value.toUpperCase())}
                    placeholder="e.g. INV"
                    className="font-mono"
                  />
                </Field>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserRound className="size-4" /> Owner account
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full name" error={form.errors.name}>
                  <Input
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    placeholder="Your name"
                  />
                </Field>

                <Field label="Email" error={form.errors.email}>
                  <Input
                    type="email"
                    value={form.data.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                    placeholder="owner@example.com"
                  />
                </Field>

                <Field label="Username" error={form.errors.username}>
                  <Input
                    value={form.data.username}
                    onChange={(event) => form.setData('username', event.target.value)}
                    placeholder="owner"
                  />
                </Field>

                <Field label="Password" error={form.errors.password}>
                  <Input
                    type="password"
                    value={form.data.password}
                    onChange={(event) => form.setData('password', event.target.value)}
                    placeholder="At least 8 characters"
                  />
                </Field>

                <Field label="Confirm password" error={form.errors.password_confirmation}>
                  <Input
                    type="password"
                    value={form.data.password_confirmation}
                    onChange={(event) => form.setData('password_confirmation', event.target.value)}
                    placeholder="Repeat password"
                  />
                </Field>
              </CardContent>
            </Card>

            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <p className="max-w-md text-xs text-muted-foreground">
                You will become the organization owner and platform administrator. Add your first company after signing in.
              </p>
              <Button type="submit" disabled={form.processing} className="gap-2">
                <Building2 className="size-4" />
                {form.processing ? 'Setting up…' : 'Create business'}
              </Button>
            </div>
          </form>
        </div>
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

SetupPage.layout = (page: any) => page
