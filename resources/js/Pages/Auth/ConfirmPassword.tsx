import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function ConfirmPasswordPage() {
  const { props } = usePage<any>()
  const { errors } = props
  const [password, setPassword] = useState('')
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background px-4">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">Confirm your password</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">This is a secure area. Confirm your password to continue.</p>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setConfirming(true)
              router.post('/confirm-password', { password }, { onFinish: () => setConfirming(false) })
            }}
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              Password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                autoComplete="current-password" autoFocus />
            </label>
            {errors?.password && <p className="text-xs text-red-500">{errors.password}</p>}
            <Button type="submit" className="h-10 w-full" disabled={confirming}>
              {confirming ? 'Confirming...' : 'Confirm'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

ConfirmPasswordPage.layout = (page: any) => page
