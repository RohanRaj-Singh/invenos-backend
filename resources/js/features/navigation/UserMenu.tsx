import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Building2, ChevronDown, LogOut, Server, UserRound } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { cn } from '@/lib/utils'
import type { PageProps } from '@/types'

export default function UserMenu() {
    const { props } = usePage()
    const page = props as unknown as PageProps
    const { user } = useAuth()
    const [open, setOpen] = useState(false)

    if (!user) return null

    const isPlatformAdmin = user.is_platform_admin === true
    const hasWorkspaceAccess =
        page.organizationAdmin === true ||
        (page.organizations ?? []).some((organization) => organization.is_admin) ||
        (page.companies ?? []).length > 1

    const itemClass =
        'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="flex items-center gap-1.5 rounded-full text-primary"
                aria-haspopup="menu"
                aria-expanded={open}
                title={user.name}
            >
                <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold">
                    {(user.name?.[0] || '?').toUpperCase()}
                </span>
                <ChevronDown className="size-3 text-muted-foreground" />
            </button>

            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div
                        role="menu"
                        className="absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-lg"
                    >
                        <div className="border-b border-border px-2.5 py-2">
                            <p className="truncate text-xs font-medium text-foreground">{user.name}</p>
                            <p className="truncate text-[10px] text-muted-foreground">
                                {page.company?.name ?? page.organization?.name ?? 'Home'}
                            </p>
                        </div>

                        <button
                            type="button"
                            className={itemClass}
                            onClick={() => {
                                setOpen(false)
                                router.visit('/profile')
                            }}
                        >
                            <UserRound className="size-3.5" />
                            Profile
                        </button>

                        {hasWorkspaceAccess && (
                            <button
                                type="button"
                                className={itemClass}
                                onClick={() => {
                                    setOpen(false)
                                    router.visit('/workspace')
                                }}
                            >
                                <Building2 className="size-3.5" />
                                Home
                            </button>
                        )}

                        {isPlatformAdmin && (
                            <button
                                type="button"
                                className={itemClass}
                                onClick={() => {
                                    setOpen(false)
                                    router.visit('/utilities/system-health')
                                }}
                            >
                                <Server className="size-3.5" />
                                System health
                            </button>
                        )}

                        <div className="my-1 border-t border-border" />
                        <button
                            type="button"
                            className={cn(itemClass, 'text-red-600 hover:text-red-700')}
                            onClick={() => {
                                setOpen(false)
                                router.post('/logout')
                            }}
                        >
                            <LogOut className="size-3.5" />
                            Sign out
                        </button>
                    </div>
                </>
            )}
        </div>
    )
}
