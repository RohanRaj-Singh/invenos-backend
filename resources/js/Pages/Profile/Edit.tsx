import { Head, useForm, usePage } from '@inertiajs/react'
import { ArrowLeft, KeyRound, Save, Trash2, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function ProfileEditPage() {
  const { props } = usePage<any>()
  const user = props.auth?.user

  const profileForm = useForm({ name: user?.name ?? '', email: user?.email ?? '', current_password: '' })
  const passwordForm = useForm({ current_password: '', password: '', password_confirmation: '' })
  const deleteForm = useForm({ password: '' })

  return (
    <>
      <Head title="Profile" />
      <div className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
            <UserRound className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Profile</h1>
            <p className="text-sm text-muted-foreground">Your account information and password.</p>
          </div>
        </div>

        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Account information</h2>
            <form
              onSubmit={(e) => { e.preventDefault(); profileForm.patch('/profile', { preserveScroll: true, onSuccess: () => profileForm.reset('current_password') }) }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium">Name</label>
                <input value={profileForm.data.name} onChange={(e) => profileForm.setData('name', e.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" />
                {profileForm.errors.name && <p className="mt-1 text-xs text-red-500">{profileForm.errors.name}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Email</label>
                <input type="email" value={profileForm.data.email} onChange={(e) => profileForm.setData('email', e.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" />
                {profileForm.errors.email && <p className="mt-1 text-xs text-red-500">{profileForm.errors.email}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Current password</label>
                <input type="password" autoComplete="current-password" value={profileForm.data.current_password} onChange={(e) => profileForm.setData('current_password', e.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" />
                <p className="mt-1 text-[11px] text-muted-foreground">Required only when changing your email.</p>
                {profileForm.errors.current_password && <p className="mt-1 text-xs text-red-500">{profileForm.errors.current_password}</p>}
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Role: {user?.role}</span>
              </div>
              <Button type="submit" disabled={profileForm.processing} className="gap-1.5"><Save className="size-4" /> Save</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Change password</h2>
            <form
              onSubmit={(e) => { e.preventDefault(); passwordForm.put('/password', { preserveScroll: true, onSuccess: () => passwordForm.reset() }) }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium">Current password</label>
                <input type="password" autoComplete="current-password" value={passwordForm.data.current_password} onChange={(e) => passwordForm.setData('current_password', e.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" />
                {passwordForm.errors.current_password && <p className="mt-1 text-xs text-red-500">{passwordForm.errors.current_password}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">New password</label>
                <input type="password" autoComplete="new-password" value={passwordForm.data.password} onChange={(e) => passwordForm.setData('password', e.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" />
                {passwordForm.errors.password && <p className="mt-1 text-xs text-red-500">{passwordForm.errors.password}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Confirm new password</label>
                <input type="password" autoComplete="new-password" value={passwordForm.data.password_confirmation} onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" />
              </div>
              <Button type="submit" disabled={passwordForm.processing} className="gap-1.5"><KeyRound className="size-4" /> Change password</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="text-sm font-semibold text-red-600">Delete account</h2>
            <p className="text-xs text-muted-foreground">This permanently removes your account and signs you out.</p>
            <form
              onSubmit={(e) => { e.preventDefault(); deleteForm.delete('/profile', { preserveScroll: true }) }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input type="password" placeholder="Confirm your password" value={deleteForm.data.password} onChange={(e) => deleteForm.setData('password', e.target.value)} className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm" />
              <Button type="submit" variant="destructive" disabled={deleteForm.processing} className="gap-1.5"><Trash2 className="size-4" /> Delete</Button>
            </form>
            {deleteForm.errors.password && <p className="text-xs text-red-500">{deleteForm.errors.password}</p>}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
