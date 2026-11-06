import { router, usePage } from '@inertiajs/react'
import { ArrowRight, Building2, Plus } from 'lucide-react'
import { clearCompanyScopedClientState } from '@/features/company/client-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { PageProps } from '@/types'

export default function WorkspaceIndexPage() {
    const { props } = usePage()
    const page = props as unknown as PageProps
    const organization = page.organization
    const organizations = page.organizations ?? []
    const companies = page.companies ?? []
    const organizationPermissions = page.organizationPermissions ?? []
    const adminOrganizations = organizations.filter((candidate) => candidate.is_admin)
    const canCreateCompany = Boolean(
        organization
        && (organizationPermissions.includes('organization.companies.create')
            || (page.organizationAdmin && organizationPermissions.length === 0)),
    )
    const canChooseBusinessGroup = !page.organizationAdmin && adminOrganizations.length > 0
    const businesses = organization
        ? companies.filter((company) => company.organization.id === organization.id)
        : companies
    const showBusinessGroupName = !organization && organizations.length > 1

    const openBusiness = (companyId: number) => {
        clearCompanyScopedClientState()
        router.post('/company/switch', { company_id: companyId })
    }

    const initials = (name: string) =>
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('')

    return (
        <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Building2 className="size-5 text-primary" />
                </div>
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Welcome to Invenos</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Choose a business to get started.
                    </p>
                </div>
            </div>

            {businesses.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
                            <Building2 className="size-5 text-muted-foreground" />
                        </div>

                        {canCreateCompany ? (
                            <>
                                <div className="space-y-1">
                                    <h2 className="text-sm font-semibold">No businesses yet</h2>
                                    <p className="max-w-md text-sm text-muted-foreground">
                                        Add your first business to start using Invenos.
                                    </p>
                                </div>
                                <Button className="gap-2" onClick={() => router.visit('/organization/companies')}>
                                    <Plus className="size-4" />
                                    Create business
                                </Button>
                            </>
                        ) : canChooseBusinessGroup ? (
                            <>
                                <div className="space-y-1">
                                    <h2 className="text-sm font-semibold">Choose a business group</h2>
                                    <p className="max-w-md text-sm text-muted-foreground">
                                        Select a business group to create or manage its businesses.
                                    </p>
                                </div>
                                <Button onClick={() => router.visit('/organization/select')}>
                                    Choose business group
                                </Button>
                            </>
                        ) : (
                            <div className="space-y-1">
                                <h2 className="text-sm font-semibold">No business access yet</h2>
                                <p className="max-w-md text-sm text-muted-foreground">
                                    Ask your business administrator to give you access to a business.
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {businesses.map((business) => (
                        <Card key={business.id}>
                            <CardContent className="flex flex-col gap-4 p-4">
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                                        {initials(business.name)}
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="truncate text-sm font-semibold">{business.name}</h2>
                                        {showBusinessGroupName && (
                                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                {business.organization.name}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <Button
                                    className="w-full gap-2"
                                    onClick={() => openBusiness(business.id)}
                                >
                                    Open business
                                    <ArrowRight className="size-4" />
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
