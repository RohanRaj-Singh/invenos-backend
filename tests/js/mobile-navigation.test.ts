import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  activeNavigationKey,
  isNavigationItemActive,
  selectPrimaryNavigation,
} from '../../resources/js/features/navigation/mobile-navigation-core.ts'
import type { NavigationItem } from '../../resources/js/features/navigation/registry.ts'

const icon = () => null

/**
 * Local fixture mirroring the registry keys the primary bar cares about.
 * The registry itself imports app modules through the `@` alias, which Node's
 * test runner cannot resolve; the catalog and registry are covered by the
 * TypeScript build and the Playwright reports navigation spec.
 */
const items: NavigationItem[] = [
  { key: 'home', label: 'Home', href: '/', icon },
  { key: 'sales-list', label: 'Sales List', href: '/sales', icon },
  { key: 'sales-create', label: 'Create Sale', href: '/sales/pos', icon },
  { key: 'inventory', label: 'Inventory', href: '/inventory', icon },
  { key: 'purchases', label: 'Purchases', href: '/purchases', icon },
]

function primary(available = items): NavigationItem[] {
  return selectPrimaryNavigation(available)
}

test('primary destinations reuse the registry definitions', () => {
  const selected = primary()
  assert.deepEqual(selected.map((item) => item.key), ['home', 'sales-list', 'inventory'])
  assert.deepEqual(selected.map((item) => item.href), ['/', '/sales', '/inventory'])
  assert.deepEqual(selected.map((item) => item.label), ['Home', 'Sales', 'Inventory'])
})

test('a missing primary destination promotes the next permitted one', () => {
  const noSales = items.filter((item) => item.key !== 'sales-list')
  assert.deepEqual(primary(noSales).map((item) => item.key), ['home', 'inventory', 'purchases'])

  const noSalesNoInventory = noSales.filter((item) => item.key !== 'inventory')
  assert.deepEqual(primary(noSalesNoInventory).map((item) => item.key), ['home', 'purchases'])
})

test('the most specific destination wins the active state', () => {
  const selected = primary()
  assert.equal(activeNavigationKey(selected, '/'), 'home')
  assert.equal(activeNavigationKey(selected, '/sales'), 'sales-list')
  assert.equal(activeNavigationKey(selected, '/sales/1'), 'sales-list')
  assert.equal(activeNavigationKey(selected, '/inventory/product/1'), 'inventory')
  assert.equal(activeNavigationKey(selected, '/payments'), null)
  assert.equal(activeNavigationKey(selected, '/sales?page=2'), 'sales-list')

  const sales = items.find((item) => item.key === 'sales-list')!
  const pos = items.find((item) => item.key === 'sales-create')!
  assert.equal(activeNavigationKey([sales, pos], '/sales/pos'), 'sales-create')
  assert.equal(activeNavigationKey([sales], '/sales/1'), 'sales-list')
})

test('active matching is segment-safe, not substring-based', () => {
  const sales = items.find((item) => item.key === 'sales-list')!
  assert.equal(isNavigationItemActive(sales, '/sales'), true)
  assert.equal(isNavigationItemActive(sales, '/sales/1'), true)
  assert.equal(isNavigationItemActive(sales, '/salesforce'), false)
  assert.equal(isNavigationItemActive(sales, '/sales-return'), false)
})
