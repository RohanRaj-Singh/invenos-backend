import { router } from '@inertiajs/react'
import { Construction, ShieldAlert } from 'lucide-react'
import { SettingsLayout, SettingsSection } from '../components/SettingsComponents'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function UsersUnavailablePage() {
  return (
    <SettingsLayout>
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-indigo-500/5">
            <ShieldAlert className="size-5 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">User administration has moved</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              User administration is now organization-scoped. The old mock screen has been removed.
            </p>
          </div>
        </div>

        <SettingsSection title="Where to manage users">
          <Card>
            <CardContent className="space-y-4 p-5 text-sm text-muted-foreground">
              <p>
                Organization members, roles, membership status, and company access are managed
                under the Organization section of the sidebar.
              </p>
              <p>
                New users join through organization invitations. Invitation links are created
                from the Organization &gt; Invitations screen.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button className="gap-2" onClick={() => router.visit('/organization/members')}>
                  <Construction className="size-4" />
                  Organization members
                </Button>
                <Button variant="outline" className="gap-2" onClick={() => router.visit('/organization/invitations')}>
                  Invitations
                </Button>
              </div>
            </CardContent>
          </Card>
        </SettingsSection>

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => router.visit('/settings')}>
            Back to Settings
          </Button>
        </div>
      </div>
    </SettingsLayout>
  )
}
