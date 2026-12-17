import type { LucideIcon } from 'lucide-react'
import { Building2, Package, Percent, Printer, ShoppingBag, ShoppingCart, Users } from 'lucide-react'

export type Can = (module: string, action: string) => boolean

export interface SettingsCategory {
  id: string
  label: string
  description: string
  href: string
  icon: LucideIcon
  sections: string[]
  visible: (can: Can) => boolean
  match?: string[]
}

export const SETTINGS_CATEGORIES: SettingsCategory[] = [
  {
    id: 'general',
    label: 'General',
    description: 'Business identity, contact details, currency, dates and timezone.',
    href: '/company/settings/general',
    icon: Building2,
    sections: ['Company profile', 'Regional preferences'],
    visible: (can) => can('settings', 'view'),
  },
  {
    id: 'sales',
    label: 'Sales & POS',
    description: 'Counter defaults, receipts and how sale numbers are issued.',
    href: '/company/settings/sales',
    icon: ShoppingCart,
    sections: ['POS preferences', 'Receipts', 'Sales numbering'],
    visible: (can) => can('settings', 'view'),
  },
  {
    id: 'purchases',
    label: 'Purchases',
    description: 'How purchase bills are numbered and recorded.',
    href: '/company/settings/purchases',
    icon: ShoppingBag,
    sections: ['Purchase numbering'],
    visible: (can) => can('settings', 'view'),
  },
  {
    id: 'inventory',
    label: 'Inventory',
    description: 'Stock behaviour and inventory defaults for this company.',
    href: '/company/settings/inventory',
    icon: Package,
    sections: ['Stock preferences', 'Returns & accounting', 'Production & costing'],
    visible: (can) => can('settings', 'view'),
  },
  {
    id: 'printing',
    label: 'Printing & Documents',
    description: 'Print profiles, paper sizes, branding and what each document shows.',
    href: '/company/settings/printing',
    icon: Printer,
    sections: ['Document types', 'Print profiles', 'Document contents'],
    visible: (can) => can('settings', 'view'),
  },
  {
    id: 'employees',
    label: 'Login Accounts & Access',
    description: 'Manage people who can sign in to Invenos: roles, status, passwords and capabilities.',
    href: '/company/employees',
    icon: Users,
    sections: ['Login accounts', 'Roles & status', 'Capabilities', 'Discount limits'],
    visible: (can) => can('employees', 'manage'),
    match: ['/company/employees'],
  },
  {
    id: 'commissions',
    label: 'Sales Commissions',
    description: 'Sales commission rules, effective dates, enablement and approval.',
    href: '/company/settings/commissions',
    icon: Percent,
    sections: ['Commission rules', 'Behaviour'],
    visible: (can) => can('commissions', 'manage'),
    match: ['/company/commission-rules'],
  },
]

export function visibleSettingsCategories(can: Can): SettingsCategory[] {
  return SETTINGS_CATEGORIES.filter((category) => category.visible(can))
}

export function settingsCategory(id: string): SettingsCategory | undefined {
  return SETTINGS_CATEGORIES.find((category) => category.id === id)
}
