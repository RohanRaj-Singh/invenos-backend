import { Head, router, useForm, usePage } from '@inertiajs/react'
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Admin {
  id: number
  user_id: number
  name: string | null
  email: string | null
  active: boolean
  is_primary: boolean
}

export default function PlatformAdminsPage() {
  const { props } = usePage<any>()
  const admins: Admin[] = props.admins ?? []
  const candidates: { id: number; name: string; email: string }[] = props.candidates ?? []
  const form = useForm<{ user_id: string }>({ user_id: '' })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/platform/admins', { preserveScroll: true, onSuccess: () => form.reset() })
  }

  return (
    <>
      <Head title="Super Admins" />
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
            <ShieldCheck className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Super Admins</h1>
            <p className="text-sm text-muted-foreground">Global platform administrators.</p>
          </div>
        </div>

        <Card>
          <CardContent className="divide-y divide-border p-0">
            {admins.map((admin) => (
              <div key={admin.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{admin.name ?? 'Unknown user'}</span>
                    {admin.is_primary && <Badge variant="outline">Primary</Badge>}
                    {!admin.active && <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{admin.email}</p>
                </div>
                {admin.is_primary ? (
                  <span className="text-xs text-muted-foreground">Protected</span>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-red-600"
                    onClick={() => router.delete(`/platform/admins/${admin.id}`, { preserveScroll: true })}
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                )}
              </div>
            ))}
            {admins.length === 0 && <p className="p-4 text-sm text-muted-foreground">No administrators.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Add a super admin</h2>
            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
              <select
                value={form.data.user_id}
                onChange={(e) => form.setData('user_id', e.target.value)}
                className="h-9 flex-1 rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="">Select a user…</option>
                {candidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} ({candidate.email})
                  </option>
                ))}
              </select>
              <Button type="submit" disabled={form.processing || !form.data.user_id} className="gap-1.5">
                <UserPlus className="size-4" /> Add
              </Button>
            </form>
            {form.errors.user_id && <p className="text-xs text-red-500">{form.errors.user_id}</p>}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
