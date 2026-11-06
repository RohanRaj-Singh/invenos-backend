import { router, usePage } from '@inertiajs/react'
import { Building2, Home, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PageProps } from '@/types'

export default function NoCompanyPage() {
  const { props } = usePage()
  const page = props as unknown as PageProps
  const user = page.auth?.user
  const hasHomeAccess =
    page.organizationAdmin === true
    || (page.organizations ?? []).some((organization) => organization.is_admin)
    || (page.companies ?? []).length > 0

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary">
          <Building2 className="size-7 text-primary-foreground" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight">No business access yet</h1>
          <p className="text-sm text-muted-foreground">
            {user?.name ? `${user.name}, ask` : 'Ask'} your business administrator to give you
            access to a business.
          </p>
        </div>

        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          {hasHomeAccess && (
            <Button className="gap-2" onClick={() => router.visit('/workspace')}>
              <Home className="size-4" />
              Go to Home
            </Button>
          )}
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => router.post('/logout')}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </div>
    </div>
  )
}

NoCompanyPage.layout = (page: any) => page
