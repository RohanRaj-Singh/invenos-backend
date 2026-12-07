import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  convertQuantityOnUnitChange,
  isWholeUnit,
} from '../../resources/js/domain/products/unit-quantity.ts'

test('switching from a pack of 10kg to grams keeps the same product amount', () => {
  // 2 packs x 10,000 g = 20,000 g. Jumping to 2 grams lost 99.99% of the stock.
  assert.equal(convertQuantityOnUnitChange(2, 10000, 1), 20000)
})

test('switching from grams up to kilograms shrinks the number', () => {
  assert.equal(convertQuantityOnUnitChange(20000, 1, 1000), 20)
})

test('same-size units leave the quantity untouched', () => {
  assert.equal(convertQuantityOnUnitChange(3, 1, 1), 3)
})

test('conversion is reversible', () => {
  const down = convertQuantityOnUnitChange(2, 10000, 1)
  assert.equal(convertQuantityOnUnitChange(down, 1, 10000), 2)
})

test('float noise is trimmed', () => {
  assert.equal(convertQuantityOnUnitChange(0.3, 1, 1), 0.3)
  assert.equal(convertQuantityOnUnitChange(3, 1, 10), 0.3)
})

test('invalid input degrades to the original quantity instead of NaN', () => {
  assert.equal(convertQuantityOnUnitChange(5, 0, 1), 5)
  assert.equal(convertQuantityOnUnitChange(5, 1, 0), 5)
  assert.equal(convertQuantityOnUnitChange(5, NaN, 1), 5)
  assert.equal(convertQuantityOnUnitChange(0, 10, 1), 0)
})

test('a pack larger than one base unit is a whole thing', () => {
  assert.equal(isWholeUnit(10), true)
  assert.equal(isWholeUnit(1), true)
  assert.equal(isWholeUnit(0.5), false)
  assert.equal(isWholeUnit(0.001), false)
})
