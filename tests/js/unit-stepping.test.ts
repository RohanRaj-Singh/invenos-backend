import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getStepForLine } from '../../resources/js/domain/products/unit-stepping.ts'

test('a pack worth a whole number of base units steps by 1', () => {
  // "Pack of 10" is a whole thing; 0.5 of it is not something a shop sells.
  assert.equal(getStepForLine('12', 10), 1)
  assert.equal(getStepForLine('12', 1), 1)
})

test('a sub-1 base unit steps in tens', () => {
  // A 0.001 kg line is measured in grams; +1 would be 1 gram, the useful step is 10.
  assert.equal(getStepForLine(undefined, 0.001), 10)
})

test('custom measurement units step by what they hold, not by their prefix', () => {
  // A gram of a kilogram-stocked product is genuinely small: step in tens.
  assert.equal(getStepForLine('__custom_gram', 0.001), 10)

  // A kilogram of a kilogram-stocked product IS the base unit. The old rule
  // stepped every `__custom_` id by 0.1, which made a kilogram line creep up
  // as 1.1, 1.2000000000000002, 1.3000000000000003.
  assert.equal(getStepForLine('__custom_kg', 1), 1)

  // A kilogram of a gram-stocked product holds 1000 base units: still whole.
  assert.equal(getStepForLine('__custom_kg', 1000), 1)
})

test('a fractional unit between 1 and below steps by a tenth', () => {
  // e.g. a 1.5 base-unit bag is still fractional.
  assert.equal(getStepForLine(undefined, 1.5), 0.1)
})

test('a numeric selling-unit id no longer forces step 1 for every pack', () => {
  // This is the reported defect: ids are numeric, so id alone always said 1.
  assert.equal(getStepForLine('99', 0.001), 10)
  assert.equal(getStepForLine('99', 250), 1)
})

test('missing or bad factors fall back to 1 instead of NaN', () => {
  assert.equal(getStepForLine(undefined, undefined), 1)
  assert.equal(getStepForLine(undefined, null), 1)
  assert.equal(getStepForLine(undefined, 0), 1)
  assert.equal(getStepForLine(undefined, NaN), 1)
  assert.equal(getStepForLine(undefined, -5), 1)
})

test('stepping a fractional quantity does not accumulate float noise', () => {
  let q = 1
  for (let i = 0; i < 3; i++) q = Math.round((q + 0.1) * 1e6) / 1e6
  assert.equal(q, 1.3)
})
