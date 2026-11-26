import { useMemo, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Building2, Check, ChevronsUpDown, Search } from 'lucide-react'
import { toast } from 'sonner'
import { clearCompanyScopedClientState } from '@/features/company/client-state'
import { useCompanyContext } from '@/features/company/use-company'
import { cn } from '@/lib/utils'
import type { CompanySummary } from '@/types'

function hasPosCart(): boolean {
    try {
        return !!sessionStorage.getItem('invenos-pos-cart')
    } catch {
        return false
    }
}

export default function CompanySwitcher({ compact = false }: { compact?: boolean }) {
    const { url } = usePage()
    const { company, companies } = useCompanyContext()
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')

    const grouped = useMemo(() => {
        const filtered = companies.filter((candidate) => {
            const q = query.trim().toLowerCase()
            if (!q) return true

            return (
                candidate.name.toLowerCase().includes(q) ||
                candidate.code.toLowerCase().includes(q) ||
                (candidate.organization?.name ?? '').toLowerCase().includes(q)
            )
        })

        return filtered.reduce<Record<string, CompanySummary[]>>((groups, candidate) => {
            const key = candidate.organization?.name ?? 'Business'
            groups[key] = groups[key] ?? []
            groups[key].push(candidate)

            return groups
        }, {})
    }, [companies, query])

    if (!company || companies.length === 0) {
        return null
    }

    if (companies.length === 1) {
        return (
            <div
                className={cn(
                    'flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs',
                    compact ? 'max-w-[160px]' : 'max-w-[260px]',
                )}
                title={`${company.name} — ${company.organization?.name ?? 'Business'}`}
            >
                <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 truncate font-medium">{company.name}</span>
            </div>
        )
    }

    const switchTo = (target: CompanySummary) => {
        if (target.id === company.id) {
            setOpen(false)
            return
        }

        if (url.startsWith('/sales/pos') && hasPosCart()) {
            const confirmed = window.confirm(
                'Switching businesses will clear the current POS cart. Continue?',
            )

            if (!confirmed) return
        }

        setOpen(false)
        setQuery('')

        router.post('/company/switch', { company_id: target.id }, {
            preserveScroll: true,
            onSuccess: () => clearCompanyScopedClientState(),
            onError: (errors) => {
                const first = Object.values(errors)[0]
                    toast.error(String(first || 'Unable to switch business.'))
            },
        })
    }

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className={cn(
                    'flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs transition-colors hover:bg-muted',
                    compact ? 'max-w-[160px]' : 'max-w-[260px]',
                )}
                aria-haspopup="listbox"
                aria-expanded={open}
                title={`${company.name} — ${company.organization?.name ?? 'Business'}`}
            >
                <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 text-left">
                    <span className="block truncate font-medium">{company.name}</span>
                    {!compact && (
                        <span className="block truncate text-[10px] text-muted-foreground">
                            {company.organization?.name ?? 'Business'}
                        </span>
                    )}
                </span>
                <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
            </button>

            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div className="absolute right-0 top-full z-50 mt-1 w-80 overflow-hidden rounded-xl border border-border bg-popover shadow-lg">
                        {companies.length > 6 && (
                            <div className="border-b border-border p-2">
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        value={query}
                                        onChange={(event) => setQuery(event.target.value)}
                                        placeholder="Search businesses..."
                                        className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2 text-xs outline-none focus:border-ring"
                                        autoFocus
                                    />
                                </div>
                            </div>
                        )}

                        <div className="max-h-80 overflow-y-auto p-1">
                            {Object.entries(grouped).length === 0 && (
                                <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                                    No matching businesses.
                                </div>
                            )}

                            {Object.entries(grouped).map(([organizationName, organizationCompanies]) => (
                                <div key={organizationName} className="py-1">
                                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        {organizationName}
                                    </div>
                                    {organizationCompanies.map((candidate) => {
                                        const active = candidate.id === company.id

                                        return (
                                            <button
                                                key={candidate.id}
                                                type="button"
                                                onClick={() => switchTo(candidate)}
                                                className={cn(
                                                    'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted',
                                                    active && 'bg-primary/5',
                                                )}
                                            >
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate font-medium">
                                                        {candidate.name}
                                                    </span>
                                                </span>
                                                {active && <Check className="size-3.5 shrink-0 text-primary" />}
                                            </button>
                                        )
                                    })}
                                </div>
                            ))}
                        </div>

                    </div>
                </>
            )}
        </div>
    )
}
