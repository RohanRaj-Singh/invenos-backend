import { router } from '@inertiajs/react'
import { Building2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface OrganizationOption {
    id: number
    name: string
    code: string
}

interface SelectOrganizationProps {
    organizations: OrganizationOption[]
    currentOrganizationId: number | null
}

/**
 * Organization picker for a user with more than one accessible business and no
 * active organization context. Ordinary members may use this to reach companies
 * they are authorized to access; organization administration remains admin-only.
 */
export default function SelectOrganizationPage({
    organizations,
    currentOrganizationId,
}: SelectOrganizationProps) {
    const choose = (organizationId: number) => {
        router.post('/organization/switch', { organization_id: organizationId })
    }

    return (
        <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Building2 className="size-5 text-primary" />
                </div>
                <div>
                    <h1 className="text-xl font-semibold tracking-tight">Choose a business</h1>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        Your account can access more than one business. Choose one to continue.
                    </p>
                </div>
            </div>

            <div className="space-y-2">
                {organizations.map((organization) => (
                    <button
                        key={organization.id}
                        type="button"
                        onClick={() => choose(organization.id)}
                        className="w-full text-left"
                    >
                        <Card
                            size="sm"
                            className={cn(
                                'transition-colors hover:border-ring',
                                organization.id === currentOrganizationId && 'border-primary/40',
                            )}
                        >
                            <CardContent className="flex items-center justify-between p-4">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">{organization.name}</p>
                                    <p className="truncate text-xs text-muted-foreground">{organization.code}</p>
                                </div>
                                {organization.id === currentOrganizationId && (
                                    <Badge variant="outline" className="text-[10px]">Current</Badge>
                                )}
                            </CardContent>
                        </Card>
                    </button>
                ))}
            </div>
        </div>
    )
}
