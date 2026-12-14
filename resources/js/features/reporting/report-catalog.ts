import {
  Banknote,
  BookOpen,
  ClipboardList,
  FileText,
  History,
  Package,
  PieChart,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  TriangleAlert,
  Truck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'

/**
 * One source of truth for the report surfaces.
 *
 * Both the sidebar registry and the /reports landing page read this list, so a
 * report cannot be visible in one place and missing from the other.
 */

export type ReportGroup = 'financial' | 'sales' | 'purchases' | 'inventory' | 'party'

/**
 * Legacy nested permission keys shared by the server
 * (CompanyRolePermissionMap::LEGACY_ACTIONS). The canonical permission is
 * reports.view_financial, but the frontend map is keyed by this camelCase name.
 */
export type ReportPermissionAction = 'view' | 'viewFinancial'

export interface ReportDefinition {
  key: string
  label: string
  href: string
  description: string
  group: ReportGroup
  /** Financial reports additionally require reports.viewFinancial. */
  financial: boolean
  icon: LucideIcon
}

export const REPORT_GROUP_LABELS: Record<ReportGroup, string> = {
  financial: 'Financial Reports',
  sales: 'Sales Reports',
  purchases: 'Purchase Reports',
  inventory: 'Inventory Reports',
  party: 'Party Reports',
}

export const REPORT_GROUP_COLORS: Record<ReportGroup, string> = {
  financial: 'text-emerald-600 dark:text-emerald-400',
  sales: 'text-blue-600 dark:text-blue-400',
  purchases: 'text-amber-600 dark:text-amber-400',
  inventory: 'text-sky-600 dark:text-sky-400',
  party: 'text-rose-600 dark:text-rose-400',
}

export const REPORT_GROUP_ORDER: ReportGroup[] = [
  'financial',
  'sales',
  'purchases',
  'inventory',
  'party',
]

export const REPORT_CATALOG: ReportDefinition[] = [
  {
    key: 'report-day-book',
    label: 'Day Book',
    href: '/reports/day-book',
    description: 'Complete daily transaction log with sales, purchases, returns and expenses',
    group: 'financial',
    financial: true,
    icon: BookOpen,
  },
  {
    key: 'report-cash-flow',
    label: 'Cash Flow',
    href: '/reports/cash-flow',
    description: 'Cash inflows, outflows, opening and closing balances',
    group: 'financial',
    financial: true,
    icon: Banknote,
  },
  {
    key: 'report-pnl',
    label: 'Profit & Loss',
    href: '/reports/pnl',
    description: 'Revenue, COGS, expenses and net profit calculation',
    group: 'financial',
    financial: true,
    icon: TrendingUp,
  },
  {
    key: 'report-balance-sheet',
    label: 'Balance Sheet',
    href: '/reports/balance-sheet',
    description: 'Assets, liabilities, capital and equity overview',
    group: 'financial',
    financial: true,
    icon: ClipboardList,
  },
  {
    key: 'report-financial-overview',
    label: 'Financial Overview',
    href: '/reports/financial-overview',
    description: 'Combined financial position across sales, purchases and stock',
    group: 'financial',
    financial: true,
    icon: PieChart,
  },
  {
    key: 'report-sales',
    label: 'Sales Report',
    href: '/reports/sales',
    description: 'All sales transactions with totals and summaries',
    group: 'sales',
    financial: false,
    icon: ShoppingCart,
  },
  {
    key: 'report-purchases',
    label: 'Purchase Report',
    href: '/reports/purchases',
    description: 'All purchase transactions with supplier details',
    group: 'purchases',
    financial: false,
    icon: ShoppingBag,
  },
  {
    key: 'report-stock',
    label: 'Stock Report',
    href: '/reports/stock',
    description: 'Current inventory levels, values and stock status',
    group: 'inventory',
    financial: true,
    icon: Package,
  },
  {
    key: 'report-stock-ledger',
    label: 'Stock Ledger',
    href: '/reports/stock/ledger',
    description: 'Every stock movement with running quantities',
    group: 'inventory',
    financial: false,
    icon: History,
  },
  {
    key: 'report-low-stock',
    label: 'Low Stock',
    href: '/reports/stock/low-stock',
    description: 'Products at or below their minimum stock level',
    group: 'inventory',
    financial: false,
    icon: TriangleAlert,
  },
  {
    key: 'report-product-ledger',
    label: 'Product Ledger',
    href: '/reports/product-ledger',
    description: 'Per-product purchase, sale and movement timeline',
    group: 'inventory',
    financial: true,
    icon: FileText,
  },
  {
    key: 'report-party',
    label: 'Party Statement',
    href: '/reports/party',
    description: 'Customer and supplier statements with balances',
    group: 'party',
    financial: true,
    icon: Users,
  },
  {
    key: 'report-customer-ledger',
    label: 'Customer Ledger',
    href: '/reports/customers/ledger',
    description: 'Customer balances, invoices and payments',
    group: 'party',
    financial: true,
    icon: UserRound,
  },
  {
    key: 'report-supplier-ledger',
    label: 'Supplier Ledger',
    href: '/reports/suppliers/ledger',
    description: 'Supplier balances, bills and payments',
    group: 'party',
    financial: true,
    icon: Truck,
  },
]

/** The legacy permission key the frontend map actually exposes. */
export function reportPermissionAction(report: ReportDefinition): ReportPermissionAction {
  return report.financial ? 'viewFinancial' : 'view'
}
