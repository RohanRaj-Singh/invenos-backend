import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterPickerItems,
  firstEnabledIndex,
  isItemDisabled,
  lastEnabledIndex,
  nextEnabledIndex,
} from '../../resources/js/features/mobile/picker-sheet-core.ts'

const products = [
  { id: 'p1', name: 'Alpha Tea', sku: 'TEA-001', disabled: false },
  { id: 'p2', name: 'Beta Rice', sku: 'RICE-002', disabled: true },
  { id: 'p3', name: 'Gamma Oil', sku: 'OIL-003', disabled: false },
]

const label = (item: (typeof products)[number]) => item.name
const sku = (item: (typeof products)[number]) => `${item.name} ${item.sku}`
const disabled = (item: (typeof products)[number]) => item.disabled

test('local filter is case-insensitive and trims the query', () => {
  assert.deepEqual(filterPickerItems(products, '  ALPHA ', label).map((p) => p.id), ['p1'])
  assert.deepEqual(filterPickerItems(products, 'a', label).map((p) => p.id), ['p1', 'p2', 'p3'])
})

test('an empty query returns the original items', () => {
  assert.equal(filterPickerItems(products, '', label), products)
  assert.equal(filterPickerItems(products, '   ', label), products)
})

test('custom search text can include SKU or other fields', () => {
  assert.deepEqual(filterPickerItems(products, 'RICE-002', sku).map((p) => p.id), ['p2'])
})

test('no matches returns an empty list', () => {
  assert.deepEqual(filterPickerItems(products, 'nothing', label), [])
})

test('disabled helper defaults to enabled', () => {
  assert.equal(isItemDisabled(products[1], disabled), true)
  assert.equal(isItemDisabled(products[0], disabled), false)
  assert.equal(isItemDisabled(products[1]), false)
})

test('first and last enabled indices skip disabled items', () => {
  assert.equal(firstEnabledIndex(products, disabled), 0)
  assert.equal(lastEnabledIndex(products, disabled), 2)
  assert.equal(firstEnabledIndex([products[1]], disabled), -1)
  assert.equal(lastEnabledIndex([], disabled), -1)
})

test('next enabled index wraps and skips disabled items', () => {
  assert.equal(nextEnabledIndex(products, 0, 1, disabled), 2)
  assert.equal(nextEnabledIndex(products, 2, 1, disabled), 0)
  assert.equal(nextEnabledIndex(products, 0, -1, disabled), 2)
  assert.equal(nextEnabledIndex(products, 2, -1, disabled), 0)
})

test('next enabled index from an inactive state picks the right end', () => {
  assert.equal(nextEnabledIndex(products, -1, 1, disabled), 0)
  assert.equal(nextEnabledIndex(products, -1, -1, disabled), 2)
})

test('next enabled index returns -1 when nothing is selectable', () => {
  assert.equal(nextEnabledIndex([products[1]], 0, 1, disabled), -1)
  assert.equal(nextEnabledIndex([], 0, 1, disabled), -1)
})
