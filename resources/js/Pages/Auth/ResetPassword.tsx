import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function ResetPasswordPage() {
  const { props } = usePage<any>()
  const { token, email: initialEmail, errors } = props
  const [email, setEmail] = useState(initialEmail || '')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [saving, setSaving] = useState(false)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background px-4">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">Choose a new password</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setSaving(true)
              router.post('/reset-password', {
                token,
                email,
                password,
                password_confirmation: passwordConfirmation,
              }, { onFinish: () => setSaving(false) })
            }}
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                autoComplete="email" />
            </label>
            {errors?.email && <p className="text-xs text-red-500">{errors.email}</p>}
            <label className="block text-sm font-medium">
              New password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                autoComplete="new-password" />
            </label>
            {errors?.password && <p className="text-xs text-red-500">{errors.password}</p>}
            <label className="block text-sm font-medium">
              Confirm password
              <input type="password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                autoComplete="new-password" />
            </label>
            <Button type="submit" className="h-10 w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Reset password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

ResetPasswordPage.layout = (page: any) => page
