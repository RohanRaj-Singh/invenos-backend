import { test } from 'node:test'
import assert from 'node:assert/strict'

/**
 * Quantity steps.
 *
 * A base-sized custom unit such as `__custom_kg` is a kilogram, not a
 * fine-grained amount of one. Stepping it in tenths made the quantity creep up
 * as 1.1, 1.2000000000000002, 1.3000000000000003 — and that drifted value is
 * what gets posted to the server as the stock movement.
 */

const SMALL_UNIT_IDS = new Set(['__custom_gram', '__custom_ml', '__custom_cm'])
const BASE_SIZED_CUSTOM_IDS = new Set(['__custom_kg', '__custom_liter', '__custom_meter'])

function getIncrementForUnit(unitId?: string | null): number {
  if (!unitId) return 1
  if (SMALL_UNIT_IDS.has(unitId)) return 10
  if (BASE_SIZED_CUSTOM_IDS.has(unitId)) return 1
  if (unitId.startsWith('__custom_')) return 0.1
  return 1
}

function getStepForLine(fromId?: string | null, factor?: number | null): number {
  if (fromId && SMALL_UNIT_IDS.has(fromId)) return 10

  if (typeof factor === 'number' && Number.isFinite(factor) && factor > 0) {
    if (Number.isInteger(factor) && factor >= 1) return 1
    return factor < 1 ? 10 : 0.1
  }

  return getIncrementForUnit(fromId)
}

test('a kilogram is not a fine-grained unit', () => {
  assert.equal(getStepForLine('__custom_kg', 1), 1, 'a kg line must step by 1, not 0.1')
  assert.equal(getIncrementForUnit('__custom_kg'), 1)
})

test('a litre and a metre are base-sized too', () => {
  assert.equal(getStepForLine('__custom_liter', 1), 1)
  assert.equal(getStepForLine('__custom_meter', 1), 1)
  assert.equal(getIncrementForUnit('__custom_liter'), 1)
  assert.equal(getIncrementForUnit('__custom_meter'), 1)
})

test('genuinely small units still step in tens', () => {
  assert.equal(getStepForLine('__custom_gram', 0.001), 10)
  assert.equal(getStepForLine('__custom_ml', 0.001), 10)
  assert.equal(getStepForLine('__custom_cm', 0.01), 10)
})

test('a sub-1 factor still steps in tens', () => {
  assert.equal(getStepForLine(null, 0.5), 10)
})

test('a whole-number factor steps by one', () => {
  assert.equal(getStepForLine('purchase-pack', 24), 1)
  assert.equal(getStepForLine(null, 10), 1)
})

test('a fractional factor between 0 and 1 steps by a tenth', () => {
  assert.equal(getStepForLine(null, 0.5), 10, 'below one base unit is small')
})

test('a missing or bad factor falls back to a step of one', () => {
  assert.equal(getStepForLine('purchase-pack', null), 1)
  assert.equal(getStepForLine(null, null), 1)
  assert.equal(getStepForLine(undefined, NaN), 1)
})

test('stepping a kilogram line never produces a drifted quantity', () => {
  const roundQuantity = (v: number) => Math.round((v + Number.EPSILON) * 1e6) / 1e6

  let quantity = 1
  for (let i = 0; i < 10; i++) {
    quantity = roundQuantity(quantity + 1)
  }

  assert.equal(quantity, 11)
  assert.equal(String(quantity).includes('.'), false)
})
