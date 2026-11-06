import type { ReactNode } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { Activity, Building2, Home, LayoutGrid, Settings2, Users } from 'lucide-react'
import UserMenu from '@/features/navigation/UserMenu'
import { clearCompanyScopedClientState } from '@/features/company/client-state'
import { cn } from '@/lib/utils'
import type { PageProps } from '@/types'

const businessGroupTabs = [
    { label: 'Businesses', href: '/organization/companies', icon: Building2 },
    { label: 'People', href: '/organization/members', icon: Users },
    { label: 'Activity History', href: '/organization/audit', icon: Activity },
]

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
    const { url, props } = usePage()
    const page = props as unknown as PageProps
    const organization = page.organization
    const adminOrganizations = (page.organizations ?? []).filter((candidate) => candidate.is_admin)
    const isBusinessGroupArea = url === '/organization' || url.startsWith('/organization/')
    const currentOrganizationIsAdmin = page.organizationAdmin
        || adminOrganizations.some((candidate) => candidate.id === organization?.id)
    const manageHref = currentOrganizationIsAdmin
        ? '/organization/companies'
        : adminOrganizations.length > 0
            ? '/organization/select'
            : null
    const showBusinessGroupTabs = page.organizationAdmin && isBusinessGroupArea
    const showOrganizationSwitcher =
        adminOrganizations.length > 1
        || (adminOrganizations.length > 0 && !currentOrganizationIsAdmin)
    const organizationSelectorValue =
        organization && currentOrganizationIsAdmin ? organization.id : ''

    const isActive = (href: string, exact = false) =>
        exact ? url === href : url === href || url.startsWith(`${href}/`)

    const switchOrganization = (organizationId: number) => {
        if (!organizationId) return
        clearCompanyScopedClientState()
        router.post('/organization/switch', { organization_id: organizationId })
    }

    const businessGroupTabActive = (href: string) => {
        if (href === '/organization/members') {
            return url.startsWith('/organization/members') || url.startsWith('/organization/invitations')
        }

        return url === href || url.startsWith(`${href}/`)
    }

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <header
                data-print="hide"
                className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur"
            >
                <div className="flex min-w-0 items-center gap-3">
                    <Link href="/workspace" className="flex items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <LayoutGrid className="size-4" />
                        </span>
                        <span className="hidden text-sm font-semibold sm:inline">Invenos</span>
                    </Link>
                    <span className="hidden text-border sm:inline">/</span>
                    <div className="flex min-w-0 items-center gap-2">
                        <Building2 className="size-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                            <p className="truncate text-xs font-medium">
                                {organization?.name ?? 'Choose a business group'}
                            </p>
                            <p className="truncate text-[10px] text-muted-foreground">
                                Business group
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {showOrganizationSwitcher && (
                        <select
                            value={organizationSelectorValue}
                            onChange={(event) => switchOrganization(Number(event.target.value))}
                            className="h-8 max-w-[150px] rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring"
                            aria-label="Switch business group"
                        >
                            {!organizationSelectorValue && (
                                <option value="">Switch business group</option>
                            )}
                            {adminOrganizations.map((candidate) => (
                                <option key={candidate.id} value={candidate.id}>
                                    {candidate.name}
                                </option>
                            ))}
                        </select>
                    )}
                    {page.company && (
                        <Link
                            href="/"
                            className="hidden rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
                        >
                            Open {page.company.name}
                        </Link>
                    )}
                    <UserMenu />
                </div>
            </header>

            <nav className="border-b border-border bg-muted/20">
                <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2">
                    <Link
                        href="/workspace"
                        className={cn(
                            'flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                            url === '/workspace'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}
                    >
                        <Home className="size-3.5" />
                        Home
                    </Link>

                    {manageHref && (
                        <Link
                            href={manageHref}
                            className={cn(
                                'flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                                isBusinessGroupArea
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                            )}
                        >
                            <Settings2 className="size-3.5" />
                            Manage Business Group
                        </Link>
                    )}
                </div>
            </nav>

            {showBusinessGroupTabs && (
                <nav className="border-b border-border bg-background">
                    <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2">
                        {businessGroupTabs.map((tab) => {
                            const Icon = tab.icon
                            const active = businessGroupTabActive(tab.href)

                            return (
                                <Link
                                    key={tab.href}
                                    href={tab.href}
                                    className={cn(
                                        'flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                                        active
                                            ? 'bg-muted text-foreground'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                    )}
                                >
                                    <Icon className="size-3.5" />
                                    {tab.label}
                                </Link>
                            )
                        })}

                        <Link
                            href="/organization"
                            className={cn(
                                'ml-auto flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                                isActive('/organization', true)
                                    ? 'bg-muted text-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                            )}
                        >
                            <Settings2 className="size-3.5" />
                            Group settings
                        </Link>
                    </div>
                </nav>
            )}

            <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
    )
}
