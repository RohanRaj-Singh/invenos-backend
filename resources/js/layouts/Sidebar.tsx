import { useState } from 'react'
import { Link, usePage, router } from '@inertiajs/react'
import { Box, ChevronDown, ChevronRight } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { accountNavigation, companyNavigation, navigationLabel, visibleNavigation, type NavigationItem } from '@/features/navigation/registry'
import { cn } from '@/lib/utils'

interface SidebarProps {
  mobile?: boolean
  onClose?: () => void
}

export default function Sidebar({ mobile, onClose }: SidebarProps) {
  const { url, props: pageProps } = usePage()
  const { user, can, canModule, hasCapability } = useAuth()
  const company = (pageProps as any).company ?? null
  const businessType = company?.business_type as string | undefined
  const auth = { can, canModule, hasCapability, businessType }
  const navigation = visibleNavigation(companyNavigation, auth)
  const account = visibleNavigation(accountNavigation, auth)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(navigation.filter((item) => item.children).map((item) => [item.key, url.startsWith(item.href ?? '/')])),
  )

  const isActive = (href: string, exact = false) => {
    if (href === '/') return url === '/'
    return exact ? url === href : url === href || url.startsWith(`${href}/`)
  }

  const navLinkClass = (href: string, forceActive = false) =>
    cn(
      'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
      isActive(href) || forceActive
        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50',
    )

  const subLinkClass = (href: string, exact = false) =>
    cn(
      'flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] transition-colors',
      isActive(href, exact)
        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
        : 'text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/30',
    )

  const sectionToggleClass = (open: boolean, isSectionActive: boolean) =>
    cn(
      'flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors',
      open || isSectionActive
        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50',
    )

  const handleNav = (href: string) => {
    if (onClose) onClose()
    router.visit(href)
  }

  const renderItem = (item: NavigationItem) => {
    const Icon = item.icon

    if (!item.children) {
      return (
        <Link key={item.key} href={item.href ?? '/'} onClick={onClose} className={navLinkClass(item.href ?? '/')}>
          <Icon className="size-4 shrink-0" />
          <span>{navigationLabel(item, businessType)}</span>
        </Link>
      )
    }

    const open = openSections[item.key] ?? false
    const sectionActive = item.href ? url.startsWith(item.href) : false

    return (
      <div key={item.key}>
        <button
          onClick={() => setOpenSections((current) => ({ ...current, [item.key]: !open }))}
          className={sectionToggleClass(open, sectionActive)}
        >
          <span className="flex items-center gap-3">
            <Icon className="size-4 shrink-0" />
            <span>{navigationLabel(item, businessType)}</span>
          </span>
          {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        </button>
        {open && (
          <div className="ml-4 space-y-0.5 pt-0.5">
            {item.children.map((child) => (
              <button
                key={child.key}
                onClick={() => handleNav(child.href ?? '/')}
                className={subLinkClass(child.href ?? '/', child.href === item.href)}
              >
                {navigationLabel(child, businessType)}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <aside
      className={cn(
        mobile ? 'flex flex-col w-64' : 'hidden md:flex md:flex-col md:w-60 lg:w-64',
        // Fill the shell rather than the viewport: the parent is already sized
        // to the visible area, and a second 100vh would overflow on mobile.
        'h-full border-r border-border bg-sidebar shrink-0',
      )}
    >
      <div className="flex items-center gap-2.5 px-5 h-14 border-b border-border">
        <div className="flex items-center justify-center size-8 rounded-lg bg-primary text-primary-foreground">
          <Box className="size-4" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="text-base font-semibold leading-tight tracking-tight">Invenos</span>
          <span className="truncate text-[10px] text-muted-foreground">{company?.name ?? 'Company ERP'}</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {company && navigation.map(renderItem)}

        {account.length > 0 && (
          <div className="pt-2 mt-2 border-t border-border space-y-0.5">
            {account.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.key}
                  href={item.href ?? '/'}
                  onClick={onClose}
                  className={navLinkClass(item.href ?? '/', item.key === 'settings' && (url.startsWith('/company/commission-rules') || url.startsWith('/company/employees')))}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>
        )}
      </nav>

      <div className="px-3 py-3 border-t border-border">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm shrink-0">
            {(user?.name?.[0] || '?').toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium truncate">{user?.name || 'Not logged in'}</span>
            <span className="text-xs text-muted-foreground">{(pageProps as any).companyRole || ''}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
