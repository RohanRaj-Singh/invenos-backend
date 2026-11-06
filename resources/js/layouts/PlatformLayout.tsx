import type { ReactNode } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { Building2, Database, HardDrive, ListOrdered, Settings2, ShieldCheck, Activity } from 'lucide-react'
import UserMenu from '@/features/navigation/UserMenu'
import { cn } from '@/lib/utils'
import type { PageProps } from '@/types'

const platformLinks = [
    { label: 'Business groups', href: '/platform/organizations', icon: Building2 },
    { label: 'Settings', href: '/settings', icon: Settings2 },
    { label: 'Backup', href: '/settings/backup', icon: Database },
    { label: 'Recycle bin', href: '/utilities/recycle-bin', icon: HardDrive },
    { label: 'System audit', href: '/utilities/audit-log', icon: ListOrdered },
    { label: 'System health', href: '/utilities/system-health', icon: Activity },
]

export default function PlatformLayout({ children }: { children: ReactNode }) {
    const { url, props } = usePage()
    const page = props as unknown as PageProps
    const hasWorkspaceAccess =
        page.organizationAdmin === true ||
        (page.organizations ?? []).some((organization) => organization.is_admin)

    const isActive = (href: string) => {
        if (href === '/settings') {
            return url === '/settings' ||
                (url.startsWith('/settings/') && !url.startsWith('/settings/backup'))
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
                    <Link href="/platform/organizations" className="flex items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background">
                            <ShieldCheck className="size-4" />
                        </span>
                        <span className="text-sm font-semibold">Invenos Platform</span>
                    </Link>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                        Console
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    {hasWorkspaceAccess && (
                        <Link
                            href="/workspace"
                            className="hidden rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
                        >
                            Home
                        </Link>
                    )}
                    <UserMenu />
                </div>
            </header>

            <nav className="border-b border-border bg-muted/20">
                <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2">
                    {platformLinks.map((link) => {
                        const Icon = link.icon
                        const active = isActive(link.href)

                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={cn(
                                    'flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                                    active
                                        ? 'bg-foreground text-background'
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
