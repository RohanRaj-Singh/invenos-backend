import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterNavigationTree } from '../../resources/js/features/navigation/navigation-search.ts'
import type { NavigationItem } from '../../resources/js/features/navigation/registry.ts'

const icon = () => null
const items: NavigationItem[] = [
  {
    key: 'sales',
    label: 'Sales',
    href: '/sales',
    icon,
    children: [
      { key: 'sales-list', label: 'Sales List', href: '/sales', icon },
      { key: 'pos', label: 'POS', href: '/sales/pos', icon },
    ],
  },
  { key: 'payments', label: 'Payments', href: '/payments', icon },
]
const label = (item: NavigationItem) => item.label

test('an empty query returns the original tree', () => {
  assert.equal(filterNavigationTree(items, '', label), items)
  assert.equal(filterNavigationTree(items, '   ', label), items)
})

test('a child match keeps the parent with only matching children', () => {
  const result = filterNavigationTree(items, 'pos', label)
  assert.equal(result.length, 1)
  assert.equal(result[0].key, 'sales')
  assert.deepEqual(result[0].children?.map((child) => child.key), ['pos'])
})

test('a parent match keeps the whole subtree', () => {
  const result = filterNavigationTree(items, 'sales', label)
  assert.equal(result[0].key, 'sales')
  assert.equal(result[0].children?.length, 2)
})

test('leaf matches survive and unrelated items are dropped', () => {
  assert.deepEqual(filterNavigationTree(items, 'payment', label).map((item) => item.key), ['payments'])
})

test('no match returns an empty list and matching is case-insensitive', () => {
  assert.deepEqual(filterNavigationTree(items, 'nothing', label), [])
  assert.deepEqual(filterNavigationTree(items, 'PAYMENTS', label).map((item) => item.key), ['payments'])
})
