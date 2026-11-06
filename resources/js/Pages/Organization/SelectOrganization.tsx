import { router, usePage } from '@inertiajs/react'
import { Building2, ChevronRight, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface OrganizationOption {
  id: number
  name: string
  code: string
}

interface SelectOrganizationProps {
  organizations: OrganizationOption[]
  currentOrganizationId: number | null
}

export default function SelectOrganizationPage() {
  const { props } = usePage()
  const page = props as unknown as SelectOrganizationProps

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary">
            <Building2 className="size-7 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Choose a business group</h1>
          <p className="text-sm text-muted-foreground">
            Your account can access more than one business group. Choose one to continue.
          </p>
        </div>

        <div className="space-y-2">
          {page.organizations.map((organization) => (
            <button
              key={organization.id}
              type="button"
              onClick={() =>
                router.post('/organization/switch', { organization_id: organization.id })
              }
              className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-muted"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{organization.name}</p>
                <p className="text-xs text-muted-foreground">Business group</p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>

        <div className="text-center">
          <Button variant="outline" className="gap-2" onClick={() => router.post('/logout')}>
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </div>
    </div>
  )
}

SelectOrganizationPage.layout = (page: any) => page
