import { useMemo, useState } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { Box, ChevronDown, ChevronRight, Search, X } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { useCompanyContext } from '@/features/company/use-company'
import { cn } from '@/lib/utils'
import type { PageProps } from '@/types'
import {
  accountNavigation,
  companyNavigation,
  moreNavigation,
  navigationLabel,
  visibleNavigation,
  type NavigationItem,
} from './registry'
import { filterNavigationTree } from './navigation-search'

interface SidebarNavigationProps {
  /** Called after choosing a destination (closes the mobile Drawer). */
  onNavigate?: () => void
  /** When provided, a close control is shown in the header. */
  onClose?: () => void
  className?: string
}

const navLinkClass =
  'flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors fine:min-h-0'
const subLinkClass =
  'flex min-h-11 w-full items-center gap-2 rounded-md px-3 py-1.5 text-[13px] transition-colors fine:min-h-0'
const activeClass = 'bg-sidebar-accent text-sidebar-accent-foreground'
const idleClass =
  'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'

/**
 * The one navigation hierarchy.
 *
 * Desktop renders it in the persistent sidebar; phones and small tablets
 * render the same component inside the side Drawer. Search, grouping, active
 * state and permission filtering therefore cannot drift between presentations.
 */
export function SidebarNavigation({ onNavigate, onClose, className }: SidebarNavigationProps) {
  const { url, props: pageProps } = usePage()
  const page = pageProps as unknown as PageProps
  const { user, can, canModule, hasCapability } = useAuth()
  const { company } = useCompanyContext()
  const [query, setQuery] = useState('')

  const businessType = company?.business_type
  const auth = { can, canModule, hasCapability, businessType }
  const getLabel = (item: NavigationItem) => navigationLabel(item, businessType)

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      visibleNavigation(companyNavigation, auth)
        .filter((item) => item.children)
        .map((item) => [item.key, url.startsWith(item.href ?? '/')]),
    ),
  )

  const navigation = useMemo(
    () => filterNavigationTree(visibleNavigation(companyNavigation, auth), query, getLabel),
    [can, canModule, hasCapability, businessType, query],
  )

  const account = useMemo(() => {
    const canAccessWorkspace =
      page.organizationAdmin === true ||
      (page.companies?.length ?? 0) > 1 ||
      page.auth?.user?.is_platform_admin === true
    const workspace = canAccessWorkspace
      ? visibleNavigation(moreNavigation, auth).filter((item) => item.key === 'workspace')
      : []

    return filterNavigationTree(
      [...workspace, ...visibleNavigation(accountNavigation, auth)],
      query,
      getLabel,
    )
  }, [can, canModule, hasCapability, businessType, query, page.organizationAdmin, page.companies, page.auth])

  const searching = query.trim() !== ''

  const isActive = (href: string, exact = false) => {
    if (href === '/') return url === '/'
    return exact ? url === href : url === href || url.startsWith(`${href}/`)
  }

  const renderItem = (item: NavigationItem) => {
    const Icon = item.icon

    if (!item.children) {
      const active = isActive(item.href ?? '/')
      return (
        <Link
          key={item.key}
          href={item.href ?? '/'}
          onClick={() => onNavigate?.()}
          aria-current={active ? 'page' : undefined}
          className={cn(navLinkClass, active ? activeClass : idleClass)}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{getLabel(item)}</span>
          </span>
        </Link>
      )
    }

    const open = searching || (openSections[item.key] ?? false)
    const sectionActive =
      (item.href ? isActive(item.href) : false) ||
      item.children.some((child) => isActive(child.href ?? '/'))

    return (
      <div key={item.key}>
        <button
          type="button"
          onClick={() =>
            setOpenSections((current) => ({ ...current, [item.key]: !open }))
          }
          aria-expanded={open}
          className={cn(navLinkClass, open || sectionActive ? activeClass : idleClass)}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{getLabel(item)}</span>
          </span>
          {open ? (
            <ChevronDown className="size-3.5 shrink-0" />
          ) : (
            <ChevronRight className="size-3.5 shrink-0" />
          )}
        </button>

        {open && (
          <div className="ml-4 space-y-0.5 pt-0.5">
            {item.children.map((child) => {
              const ChildIcon = child.icon
              const active = isActive(child.href ?? '/', child.href === item.href)
              return (
                <Link
                  key={child.key}
                  href={child.href ?? '/'}
                  onClick={() => onNavigate?.()}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    subLinkClass,
                    active
                      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/30 hover:text-sidebar-foreground',
                  )}
                >
                  <ChildIcon className="size-3.5 shrink-0" />
                  <span className="truncate">{getLabel(child)}</span>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={cn('flex h-full min-h-0 flex-col', className)}>
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Box className="size-4" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-semibold leading-tight tracking-tight">Invenos</span>
          <span className="truncate text-[10px] text-muted-foreground">
            {company?.name ?? 'Company ERP'}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:size-8"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="relative shrink-0 px-3 py-2">
        <Search className="pointer-events-none absolute left-5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search modules..."
          aria-label="Search navigation"
          autoComplete="off"
          className="h-11 w-full rounded-lg border border-input bg-background pl-8 pr-12 text-sm outline-none transition-colors focus:border-ring focus:ring-1 focus:ring-ring/30 fine:h-9 fine:pr-10"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground fine:right-3 fine:size-7"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <nav aria-label="Modules" className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {navigation.length === 0 && account.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground">
            No modules match "{query.trim()}".
          </p>
        ) : (
          <>
            {navigation.map(renderItem)}

            {account.length > 0 && (
              <div className="mt-2 space-y-0.5 border-t border-border pt-2">
                {account.map(renderItem)}
              </div>
            )}
          </>
        )}
      </nav>

      <div className="shrink-0 border-t border-border px-3 py-3">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {(user?.name?.[0] || '?').toUpperCase()}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium">{user?.name || 'Not logged in'}</span>
            <span className="text-xs capitalize text-muted-foreground">{user?.role || ''}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
