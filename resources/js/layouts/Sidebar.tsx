import { useState } from 'react'
import { Link, usePage, router } from '@inertiajs/react'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  CreditCard,
  Users,
  BarChart3,
  Stethoscope,
  ShoppingBag,
  ChevronDown,
  ChevronRight,
  Box,
  Wallet,
  Settings2,
  Trash2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { modules } from '@/data/dashboard'
import { useAuth } from '@/features/auth/AuthContext'
import { cn } from '@/lib/utils'

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Package,
  ShoppingCart,
  CreditCard,
  Users,
  BarChart3,
  Stethoscope,
  ShoppingBag,
}

interface SidebarProps {
  mobile?: boolean
  onClose?: () => void
}

export default function Sidebar({ mobile, onClose }: SidebarProps) {
  const { url, props: pageProps } = usePage()
  const { user, can, canModule } = useAuth()
  const company = (pageProps as any).company ?? null
  const [modulesOpen, setModulesOpen] = useState(false)
  const [salesOpen, setSalesOpen] = useState(url.startsWith('/sales'))
  const [purchasesOpen, setPurchasesOpen] = useState(url.startsWith('/purchases'))
  const [expensesOpen, setExpensesOpen] = useState(url.startsWith('/expenses'))
  const [reportsOpen, setReportsOpen] = useState(url.startsWith('/reports'))

  const isActive = (href: string, exact = false) => {
    if (href === '/') return url === '/'
    return exact ? url === href : url === href || url.startsWith(`${href}/`)
  }

  const isModuleActive = modules.some((m) => url === m.href)

  const navLinkClass = (href: string) =>
    cn(
      'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
      isActive(href)
        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
    )

  const subLinkClass = (href: string, exact = false) =>
    cn(
      'flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] transition-colors',
      isActive(href, exact)
        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
        : 'text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/30'
    )

  const sectionToggleClass = (open: boolean, isSectionActive: boolean) =>
    cn(
      'flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors',
      open || isSectionActive
        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
    )

  const handleNav = (href: string) => {
    if (onClose) onClose()
    router.visit(href)
  }

  return (
    <aside
      className={cn(
        mobile ? 'flex flex-col w-64' : 'hidden md:flex md:flex-col md:w-60 lg:w-64',
        'h-screen border-r border-border bg-sidebar shrink-0'
      )}
    >
      <div className="flex items-center gap-2.5 px-5 h-14 border-b border-border">
        <div className="flex items-center justify-center size-8 rounded-lg bg-primary text-primary-foreground">
          <Box className="size-4" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="text-base font-semibold leading-tight tracking-tight">Invenos</span>
          <span className="truncate text-[10px] text-muted-foreground">
            {company?.name ?? 'Company ERP'}
          </span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {company && (
          <Link href="/" onClick={onClose} className={navLinkClass('/')}>
            <LayoutDashboard className="size-4 shrink-0" />
            <span>Home</span>
          </Link>
        )}

        {canModule('inventory') && (
          <Link href="/inventory" onClick={onClose} className={navLinkClass('/inventory')}>
            <Package className="size-4 shrink-0" />
            <span>Inventory</span>
          </Link>
        )}

        {/* Sales */}
        {canModule('sales') && (
        <div>
          <button
            onClick={() => setSalesOpen(!salesOpen)}
            className={sectionToggleClass(salesOpen, url.startsWith('/sales'))}
          >
            <span className="flex items-center gap-3">
              <ShoppingCart className="size-4 shrink-0" />
              <span>Sales</span>
            </span>
            {salesOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
          {salesOpen && (
            <div className="ml-4 space-y-0.5 pt-0.5">
              <button onClick={() => handleNav('/sales')} className={subLinkClass('/sales', true)}>Sales List</button>
              {can('sales', 'create') && (
                <button onClick={() => handleNav('/sales/pos')} className={subLinkClass('/sales/pos')}>Create Sale</button>
              )}
              {can('returns', 'manage') && (
                <button onClick={() => handleNav('/sales/returns')} className={subLinkClass('/sales/returns')}>Sale Returns</button>
              )}
            </div>
          )}
        </div>
        )}

        {/* Purchases */}
        {canModule('purchases') && (
        <div>
          <button
            onClick={() => setPurchasesOpen(!purchasesOpen)}
            className={sectionToggleClass(purchasesOpen, url.startsWith('/purchases'))}
          >
            <span className="flex items-center gap-3">
              <ShoppingBag className="size-4 shrink-0" />
              <span>Purchases</span>
            </span>
            {purchasesOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
          {purchasesOpen && (
            <div className="ml-4 space-y-0.5 pt-0.5">
              <button onClick={() => handleNav('/purchases')} className={subLinkClass('/purchases', true)}>Purchase List</button>
              {can('purchases', 'create') && (
                <button onClick={() => handleNav('/purchases/new')} className={subLinkClass('/purchases/new')}>Create Purchase</button>
              )}
              {can('returns', 'manage') && (
                <button onClick={() => handleNav('/purchases/returns')} className={subLinkClass('/purchases/returns')}>Purchase Returns</button>
              )}
            </div>
          )}
        </div>
        )}

        {canModule('payments') && (
          <Link href="/payments" onClick={onClose} className={navLinkClass('/payments')}>
            <CreditCard className="size-4 shrink-0" />
            <span>Payments</span>
          </Link>
        )}

        {/* Expenses */}
        {canModule('expenses') && (
        <div>
          <button
            onClick={() => setExpensesOpen(!expensesOpen)}
            className={sectionToggleClass(expensesOpen, url.startsWith('/expenses'))}
          >
            <span className="flex items-center gap-3">
              <Wallet className="size-4 shrink-0" />
              <span>Expenses</span>
            </span>
            {expensesOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
          {expensesOpen && (
            <div className="ml-4 space-y-0.5 pt-0.5">
              <button onClick={() => handleNav('/expenses')} className={subLinkClass('/expenses', true)}>Expense List</button>
              {can('expenses', 'create') && (
                <button onClick={() => handleNav('/expenses/new')} className={subLinkClass('/expenses/new')}>Add Expense</button>
              )}
              <button onClick={() => handleNav('/expenses/categories')} className={subLinkClass('/expenses/categories')}>Expense Categories</button>
            </div>
          )}
        </div>
        )}

        {canModule('contacts') && (
          <Link href="/contacts" onClick={onClose} className={navLinkClass('/contacts')}>
            <Users className="size-4 shrink-0" />
            <span>Contacts</span>
          </Link>
        )}

        {/* Reports */}
        {canModule('reports') && (
        <div>
          <button
            onClick={() => setReportsOpen(!reportsOpen)}
            className={sectionToggleClass(reportsOpen, url.startsWith('/reports'))}
          >
            <span className="flex items-center gap-3">
              <BarChart3 className="size-4 shrink-0" />
              <span>Reports</span>
            </span>
            {reportsOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
          {reportsOpen && (
            <div className="ml-4 space-y-0.5 pt-0.5">
              <button onClick={() => handleNav('/reports/day-book')} className={subLinkClass('/reports/day-book')}>Day Book</button>
              <button onClick={() => handleNav('/reports/sales')} className={subLinkClass('/reports/sales')}>Sales Report</button>
              <button onClick={() => handleNav('/reports/purchases')} className={subLinkClass('/reports/purchases')}>Purchase Report</button>
              <button onClick={() => handleNav('/reports/stock')} className={subLinkClass('/reports/stock')}>Stock Report</button>
              <button onClick={() => handleNav('/reports/financial-overview')} className={subLinkClass('/reports/financial-overview')}>Financial Overview</button>
              <button onClick={() => handleNav('/reports/pnl')} className={subLinkClass('/reports/pnl')}>Profit & Loss</button>
              <button onClick={() => handleNav('/reports/product-ledger')} className={subLinkClass('/reports/product-ledger')}>Product Ledger</button>
            </div>
          )}
        </div>
        )}

        {company && canModule('clinic') && (
          <>
            <div className="my-3 border-t border-border" />

            <button
              onClick={() => setModulesOpen(!modulesOpen)}
              className={cn(
                'flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                modulesOpen || isModuleActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
              )}
            >
              <span className="flex items-center gap-3">
                <div className="size-4 shrink-0" />
                <span>Modules</span>
              </span>
              {modulesOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
            </button>

            {modulesOpen && (
              <div className="ml-2 space-y-0.5 pt-0.5">
                {modules.map((mod) => {
                  const Icon = iconMap[mod.icon]
                  const active = url === mod.href
                  return (
                    <button
                      key={mod.href}
                      onClick={() => handleNav(mod.href)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full text-left',
                        active
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                      )}
                    >
                      {Icon && <Icon className="size-4 shrink-0" />}
                      <div className="flex flex-col">
                        <span>{mod.label}</span>
                        <span className="text-[11px] font-normal text-sidebar-foreground/50">{mod.description}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </>
        )}

        {company && can('settings', 'view') && (
          <div className="pt-2 mt-2 border-t border-border">
            <Link href="/company/settings" onClick={onClose} className={navLinkClass('/company/settings')}>
              <Settings2 className="size-4 shrink-0" />
              <span>Settings</span>
            </Link>
          </div>
        )}

        {/* The recycle bin restores company records, so it belongs here rather
            than beside installation-wide utilities. It stays gated on the
            platform-only lifecycle permission. */}
        {company && user?.is_platform_admin && (
          <Link href="/utilities/recycle-bin" onClick={onClose} className={navLinkClass('/utilities/recycle-bin')}>
            <Trash2 className="size-4 shrink-0" />
            <span>Recycle Bin</span>
          </Link>
        )}
      </nav>

      <div className="px-3 py-3 border-t border-border">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm shrink-0">
            {(user?.name?.[0] || '?').toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium truncate">{user?.name || 'Not logged in'}</span>
            <span className="text-xs text-muted-foreground capitalize">{user?.role || ''}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
