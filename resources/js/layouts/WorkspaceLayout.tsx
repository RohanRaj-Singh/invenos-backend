import type { ReactNode } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { Activity, Building2, Home, LayoutGrid, Package, Settings2, ShieldCheck, Users } from 'lucide-react'
import UserMenu from '@/features/navigation/UserMenu'
import { useFlashToasts } from '@/features/shared/use-flash-toasts'
import { cn } from '@/lib/utils'
import type { PageProps } from '@/types'

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
    const { url, props } = usePage()
    const page = props as unknown as PageProps
    const organization = page.organization

    // The workspace shell owns utilities and administration pages, which flash
    // their real outcome (e.g. a refused permanent delete) instead of toasting
    // optimistically on the client.
    useFlashToasts()

    const isActive = (href: string, exact = false) =>
        exact ? url === href : url === href || url.startsWith(`${href}/`)

    // One nav row. Links the user cannot use are simply absent, so the bar never
    // changes shape unexpectedly between roles.
    const links: { label: string; href: string; icon: typeof Home; exact?: boolean; match?: (url: string) => boolean }[] = [
        { label: 'Home', href: '/workspace', icon: Home, exact: true },
    ]

    if (page.organizationAdmin) {
        links.push({ label: 'Team', href: '/organization/members', icon: Users })
        links.push({ label: 'Activity', href: '/organization/audit', icon: Activity })
        links.push({ label: 'Business', href: '/organization', icon: Settings2, exact: true })
    }

    if (page.catalogManage) {
        links.push({ label: 'Products', href: '/workspace/catalog/products', icon: Package })
    }

    if ((page as any).auth?.user?.is_platform_admin) {
        links.push({
            label: 'System',
            href: '/settings',
            icon: ShieldCheck,
            match: (current) => current.startsWith('/platform') || current.startsWith('/settings') || current.startsWith('/utilities'),
        })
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
                        <p className="truncate text-xs font-medium">
                            {organization?.name ?? 'Your business'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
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
                    {links.map((link) => {
                        const Icon = link.icon
                        const active = link.match ? link.match(url) : isActive(link.href, link.exact)

                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={cn(
                                    'flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                                    active
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                )}
                            >
                                <Icon className="size-3.5" />
                                {link.label}
                            </Link>
                        )
                    })}
                </div>
            </nav>

            <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
    )
}
