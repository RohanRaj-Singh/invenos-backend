import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function ForgotPasswordPage() {
  const { props } = usePage<any>()
  const { status, errors } = props
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background px-4">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">Reset your password</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">We will email you a reset link.</p>
        </CardHeader>
        <CardContent className="pt-4">
          {status && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{status}</div>}
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setSending(true)
              router.post('/forgot-password', { email }, { onFinish: () => setSending(false) })
            }}
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                autoFocus
                autoComplete="email"
              />
            </label>
            {errors?.email && <p className="text-xs text-red-500">{errors.email}</p>}
            <Button type="submit" className="h-10 w-full" disabled={sending}>
              {sending ? 'Sending...' : 'Email reset link'}
            </Button>
            <button type="button" onClick={() => router.visit('/login')} className="w-full text-center text-xs text-muted-foreground underline">
              Back to sign in
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

ForgotPasswordPage.layout = (page: any) => page
