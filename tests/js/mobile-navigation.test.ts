import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  activeNavigationKey,
  isNavigationItemActive,
  selectPrimaryNavigation,
} from '../../resources/js/features/navigation/mobile-navigation-core.ts'
import {
  companyNavigation,
  visibleNavigation,
  type NavigationAuth,
  type NavigationItem,
} from '../../resources/js/features/navigation/registry.ts'

const allowAll: NavigationAuth = {
  can: () => true,
  canModule: () => true,
  hasCapability: () => true,
  businessType: 'retail',
}

/** Mirrors the thin wiring in mobile-navigation.ts. */
function flatten(items: NavigationItem[]): NavigationItem[] {
  return items.flatMap((item) => [item, ...(item.children ? flatten(item.children) : [])])
}

function primary(auth: NavigationAuth): NavigationItem[] {
  return selectPrimaryNavigation(flatten(visibleNavigation(companyNavigation, auth)))
}

test('primary destinations reuse the registry definitions', () => {
  const items = primary(allowAll)
  assert.deepEqual(items.map((item) => item.key), ['home', 'sales-list', 'inventory'])
  assert.deepEqual(items.map((item) => item.href), ['/', '/sales', '/inventory'])
  assert.deepEqual(items.map((item) => item.label), ['Home', 'Sales', 'Inventory'])
})

test('a missing primary destination promotes the next permitted one', () => {
  const noSales = { ...allowAll, can: (module: string, action: string) => module !== 'sales' || action !== 'view' }
  assert.deepEqual(primary(noSales).map((item) => item.key), ['home', 'inventory', 'purchases'])

  const noSalesNoInventory = {
    ...noSales,
    hasCapability: (capability: string) => capability !== 'inventory.core',
  }
  assert.deepEqual(primary(noSalesNoInventory).map((item) => item.key), ['home', 'purchases'])
})

test('the most specific destination wins the active state', () => {
  const items = primary(allowAll)
  assert.equal(activeNavigationKey(items, '/'), 'home')
  assert.equal(activeNavigationKey(items, '/sales'), 'sales-list')
  assert.equal(activeNavigationKey(items, '/sales/1'), 'sales-list')
  assert.equal(activeNavigationKey(items, '/inventory/product/1'), 'inventory')
  assert.equal(activeNavigationKey(items, '/payments'), null)
  assert.equal(activeNavigationKey(items, '/sales?page=2'), 'sales-list')

  const flat = flatten(visibleNavigation(companyNavigation, allowAll))
  const sales = flat.find((item) => item.key === 'sales-list')!
  const pos = flat.find((item) => item.key === 'sales-create')!
  assert.equal(activeNavigationKey([sales, pos], '/sales/pos'), 'sales-create')
  assert.equal(activeNavigationKey([sales], '/sales/1'), 'sales-list')
})

test('active matching is segment-safe, not substring-based', () => {
  const sales = flatten(visibleNavigation(companyNavigation, allowAll))
    .find((item) => item.key === 'sales-list')!
  assert.equal(isNavigationItemActive(sales, '/sales'), true)
  assert.equal(isNavigationItemActive(sales, '/sales/1'), true)
  assert.equal(isNavigationItemActive(sales, '/salesforce'), false)
  assert.equal(isNavigationItemActive(sales, '/sales-return'), false)
})
