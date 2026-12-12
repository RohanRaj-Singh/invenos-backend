import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  Calculator,
  CreditCard,
  LayoutDashboard,
  Package,
  Receipt,
  Scissors,
  Settings2,
  ShoppingBag,
  ShoppingCart,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavigationPermission {
  module: string
  action?: string
}

export interface NavigationItem {
  key: string
  label: string
  href?: string
  icon: LucideIcon
  capability?: string
  permission?: NavigationPermission
  anyPermission?: NavigationPermission[]
  children?: NavigationItem[]
  prominent?: boolean
  mobile?: boolean
  businessTypes?: string[]
  labelByBusinessType?: Record<string, string>
}

export interface NavigationAuth {
  can: (module: string, action: string) => boolean
  canModule: (module: string) => boolean
  hasCapability: (capability: string) => boolean
  businessType?: string
}

export function navigationLabel(item: NavigationItem, businessType?: string): string {
  return (businessType ? item.labelByBusinessType?.[businessType] : undefined) ?? item.label
}

export const companyNavigation: NavigationItem[] = [
  { key: 'home', label: 'Home', href: '/', icon: LayoutDashboard },
  {
    key: 'warehouse',
    label: 'Warehouse',
    href: '/warehouse',
    icon: Building2,
    capability: 'warehouse.core',
    permission: { module: 'warehouse', action: 'view' },
    children: [
      {
        key: 'warehouse-reports',
        label: 'Warehouse Reports',
        href: '/warehouse/reports',
        icon: BarChart3,
        capability: 'reports.core',
        permission: { module: 'warehouse', action: 'reports.view' },
      },
      {
        key: 'warehouse-production',
        label: 'Production',
        href: '/warehouse/production',
        icon: Package,
        capability: 'warehouse.production',
        permission: { module: 'warehouse', action: 'production.view' },
      },
      {
        key: 'warehouse-adjustments',
        label: 'Stock Adjustments',
        href: '/warehouse/adjustments',
        icon: Package,
        capability: 'inventory.core',
        permission: { module: 'inventory', action: 'adjustStock' },
      },
      {
        key: 'warehouse-transfers',
        label: 'Transfers',
        href: '/transfers',
        icon: ArrowLeftRight,
        capability: 'warehouse.transfers',
        permission: { module: 'warehouse', action: 'transfers.view' },
      }
    ],
  },
  {
    key: 'inventory',
    label: 'Inventory',
    href: '/inventory',
    icon: Package,
    capability: 'inventory.core',
    permission: { module: 'inventory', action: 'view' },
    children: [
      {
        key: 'inventory-list',
        label: 'Product List',
        href: '/inventory',
        icon: Package,
        capability: 'inventory.core',
        permission: { module: 'inventory', action: 'view' },
      },
      {
        key: 'inventory-incoming-transfers',
        label: 'Received Stock',
        href: '/transfers',
        icon: ArrowLeftRight,
        capability: 'warehouse.transfers.receive',
        permission: { module: 'warehouse', action: 'transfers.view' },
        businessTypes: ['retail'],
      },
    ],
  },
  {
    key: 'sales',
    label: 'Sales',
    href: '/sales',
    icon: ShoppingCart,
    capability: 'sales.core',
    permission: { module: 'sales', action: 'view' },
    children: [
      { key: 'sales-list', label: 'Sales List', href: '/sales', icon: ShoppingCart, permission: { module: 'sales', action: 'view' } },
      { key: 'sales-create', label: 'Create Sale', href: '/sales/pos', icon: ShoppingCart, permission: { module: 'sales', action: 'create' } },
      { key: 'sales-returns', label: 'Sale Returns', href: '/sales/returns', icon: Receipt, capability: 'returns.core', permission: { module: 'returns', action: 'manage' } },
    ],
  },
  {
    key: 'purchases',
    label: 'Purchases',
    href: '/purchases',
    icon: ShoppingBag,
    capability: 'purchasing.core',
    permission: { module: 'purchases', action: 'view' },
    children: [
      { key: 'purchases-list', label: 'Purchase List', href: '/purchases', icon: ShoppingBag, permission: { module: 'purchases', action: 'view' } },
      { key: 'purchases-create', label: 'Create Purchase', href: '/purchases/new', icon: ShoppingBag, permission: { module: 'purchases', action: 'create' } },
      { key: 'purchases-returns', label: 'Purchase Returns', href: '/purchases/returns', icon: Receipt, capability: 'returns.core', permission: { module: 'returns', action: 'manage' } },
    ],
  },
  {
    key: 'payments',
    label: 'Payments',
    href: '/payments',
    icon: CreditCard,
    capability: 'payments.core',
    permission: { module: 'payments', action: 'view' },
  },
  {
    key: 'expenses',
    label: 'Expenses',
    href: '/expenses',
    icon: Wallet,
    capability: 'expenses.core',
    permission: { module: 'expenses', action: 'view' },
    children: [
      { key: 'expenses-list', label: 'Expense List', href: '/expenses', icon: Wallet, permission: { module: 'expenses', action: 'view' } },
      { key: 'expenses-create', label: 'Add Expense', href: '/expenses/new', icon: Wallet, permission: { module: 'expenses', action: 'create' } },
      { key: 'expenses-categories', label: 'Expense Categories', href: '/expenses/categories', icon: Wallet, permission: { module: 'expenses', action: 'view' } },
    ],
  },
  {
    key: 'contacts',
    label: 'Contacts',
    href: '/contacts',
    icon: Users,
    capability: 'contacts.core',
    permission: { module: 'contacts', action: 'view' },
  },
  {
    key: 'stitching',
    label: 'Stitching',
    href: '/stitching',
    icon: Scissors,
    capability: 'stitching.core',
    permission: { module: 'stitching', action: 'view' },
    children: [
      {
        key: 'stitching-dashboard',
        label: 'Dashboard',
        href: '/stitching',
        icon: Scissors,
        capability: 'stitching.core',
        permission: { module: 'stitching', action: 'view' },
      },
      {
        key: 'stitching-orders',
        label: 'Orders',
        href: '/stitching/orders',
        icon: Receipt,
        capability: 'stitching.core',
        permission: { module: 'stitching', action: 'view' },
      },
      {
        key: 'stitching-measurements',
        label: 'Measurement Profiles',
        href: '/stitching/measurement-profiles',
        icon: Users,
        capability: 'stitching.core',
        permission: { module: 'stitching', action: 'manageMeasurements' },
      },
      {
        key: 'stitching-garment-types',
        label: 'Garment Types',
        href: '/stitching/garment-types',
        icon: Package,
        capability: 'stitching.core',
        permission: { module: 'stitching', action: 'manageGarmentTypes' },
      },
      {
        key: 'stitching-reports',
        label: 'Reports',
        href: '/stitching/reports',
        icon: BarChart3,
        capability: 'stitching.core',
        permission: { module: 'stitching', action: 'viewReports' },
      },
      {
        key: 'stitching-settings',
        label: 'Stitching Settings',
        href: '/stitching/settings',
        icon: Settings2,
        capability: 'stitching.core',
        permission: { module: 'stitching', action: 'manageSettings' },
      },
    ],
  },
  {
    key: 'reports',
    label: 'Reports',
    href: '/reports',
    icon: BarChart3,
    capability: 'reports.core',
    permission: { module: 'reports', action: 'view' },
    children: [
      { key: 'report-day-book', label: 'Day Book', href: '/reports/day-book', icon: BarChart3, permission: { module: 'reports', action: 'view' } },
      { key: 'report-sales', label: 'Sales Report', href: '/reports/sales', icon: BarChart3, permission: { module: 'reports', action: 'view' } },
      { key: 'report-purchases', label: 'Purchase Report', href: '/reports/purchases', icon: BarChart3, permission: { module: 'reports', action: 'view' } },
      { key: 'report-stock', label: 'Stock Report', href: '/reports/stock', icon: BarChart3, permission: { module: 'reports', action: 'view_financial' } },
      { key: 'report-financial', label: 'Financial Overview', href: '/reports/financial-overview', icon: BarChart3, permission: { module: 'reports', action: 'view_financial' } },
      { key: 'report-pnl', label: 'Profit & Loss', href: '/reports/pnl', icon: BarChart3, permission: { module: 'reports', action: 'view_financial' } },
      { key: 'report-product-ledger', label: 'Product Ledger', href: '/reports/product-ledger', icon: BarChart3, permission: { module: 'reports', action: 'view_financial' } },
    ],
  },
]

export const accountNavigation: NavigationItem[] = [
  {
    key: 'settings',
    label: 'Settings',
    href: '/company/settings',
    icon: Settings2,
    anyPermission: [
      { module: 'settings', action: 'view' },
      { module: 'employees', action: 'manage' },
      { module: 'commissions', action: 'manage' },
    ],
  },
  {
    key: 'utilities',
    label: 'Utilities',
    href: '/company/utilities',
    icon: Calculator,
    anyPermission: [
      { module: 'commissions', action: 'view' },
      { module: 'commissions', action: 'manage' },
    ],
  },
]

export const moreNavigation: NavigationItem[] = [
  { key: 'workspace', label: 'Workspace', href: '/workspace', icon: ShoppingBag },
  {
    key: 'transfers',
    label: 'Transfers',
    labelByBusinessType: { retail: 'Received Stock' },
    href: '/transfers',
    icon: ArrowLeftRight,
    capability: 'warehouse.transfers.receive',
    permission: { module: 'warehouse', action: 'transfers.view' },
  },
  { key: 'warehouse', label: 'Warehouse', href: '/warehouse', icon: Building2, capability: 'warehouse.core', permission: { module: 'warehouse', action: 'view' } },
  { key: 'payments', label: 'Payments', href: '/payments', icon: CreditCard, capability: 'payments.core', permission: { module: 'payments', action: 'view' } },
  { key: 'expenses', label: 'Expenses', href: '/expenses', icon: Wallet, capability: 'expenses.core', permission: { module: 'expenses', action: 'view' } },
  { key: 'contacts', label: 'Contacts', href: '/contacts', icon: Users, capability: 'contacts.core', permission: { module: 'contacts', action: 'view' } },
  { key: 'stitching', label: 'Stitching', href: '/stitching', icon: Scissors, capability: 'stitching.core', permission: { module: 'stitching', action: 'view' } },
  { key: 'reports', label: 'Reports', href: '/reports', icon: BarChart3, capability: 'reports.core', permission: { module: 'reports', action: 'view' } },
  { key: 'settings', label: 'Settings', href: '/company/settings', icon: Settings2, anyPermission: [{ module: 'settings', action: 'view' }, { module: 'employees', action: 'manage' }, { module: 'commissions', action: 'manage' }] },
  { key: 'utilities', label: 'Utilities', href: '/company/utilities', icon: Calculator, anyPermission: [{ module: 'commissions', action: 'view' }, { module: 'commissions', action: 'manage' }] },
]

export const mobileNavigation: NavigationItem[] = [
  { key: 'home', label: 'Home', href: '/', icon: LayoutDashboard, mobile: true },
  { key: 'inventory', label: 'Inventory', href: '/inventory', icon: Package, capability: 'inventory.core', permission: { module: 'inventory', action: 'view' }, mobile: true },
  { key: 'pos', label: 'POS', href: '/sales/pos', icon: ShoppingCart, capability: 'sales.core', permission: { module: 'sales', action: 'create' }, prominent: true, mobile: true },
  { key: 'sales', label: 'Sales', href: '/sales', icon: Receipt, capability: 'sales.core', permission: { module: 'sales', action: 'view' }, mobile: true },
  { key: 'more', label: 'More', href: '#more', icon: BarChart3, mobile: true },
]

export function isNavigationItemVisible(item: NavigationItem, auth: NavigationAuth): boolean {
  if (item.businessTypes?.length && !item.businessTypes.includes(auth.businessType ?? '')) return false
  if (item.capability && !auth.hasCapability(item.capability)) return false
  if (item.anyPermission?.length) {
    return item.anyPermission.some((permission) =>
      permission.action ? auth.can(permission.module, permission.action) : auth.canModule(permission.module),
    )
  }
  if (!item.permission) return true
  return item.permission.action
    ? auth.can(item.permission.module, item.permission.action)
    : auth.canModule(item.permission.module)
}

export function visibleNavigation(items: NavigationItem[], auth: NavigationAuth): NavigationItem[] {
  return items
    .map((item) => item.children
      ? { ...item, children: visibleNavigation(item.children, auth) }
      : item)
    .filter((item) => isNavigationItemVisible(item, auth) && (!item.children || item.children.length > 0 || !item.href))
}
