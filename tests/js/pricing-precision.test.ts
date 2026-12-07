import { test } from 'node:test'
import assert from 'node:assert/strict'

/**
 * Pricing precision: the same amount of product must cost the same regardless
 * of the unit it is sold in.
 *
 * A gram of an Rs 799.83/kg product is Rs 0.79983. Rounding that price before
 * multiplying it by the quantity made 1 000 g cost Rs 799.80 — the same
 * product priced differently depending on the unit on the line.
 */

/** Mirror of computePricePerBaseUnit + computeCustomUnitPrice. */
function pricePerBase(price: number, quantity: number): number {
  if (quantity <= 0) return 0
  return price / quantity
}

function customUnitPrice(pricePerBase: number, factor: number): number {
  const raw = pricePerBase * factor
  return Math.round(raw * 1e6) / 1e6
}

function lineTotal(unitPrice: number, quantity: number): number {
  return Math.round((unitPrice * quantity + Number.EPSILON) * 100) / 100
}

test('800 PKR/kg × 1 kg is Rs 800', () => {
  const perGram = customUnitPrice(pricePerBase(800, 1), 0.001)
  assert.equal(lineTotal(perGram, 1000), 800)
  assert.equal(lineTotal(800, 1), 800)
})

test('799.83 PKR/kg costs the same in kilograms and in grams', () => {
  const perGram = customUnitPrice(pricePerBase(799.83, 1), 0.001)

  const inKg = lineTotal(799.83, 1)
  const inGrams = lineTotal(perGram, 1000)

  assert.equal(inKg, 799.83)
  assert.equal(inGrams, 799.83, '1 000 g must cost what 1 kg costs')
})

test('500 grams of an Rs 800/kg product is Rs 400', () => {
  const perGram = customUnitPrice(pricePerBase(800, 1), 0.001)
  assert.equal(lineTotal(perGram, 500), 400)
})

test('the gram price keeps enough precision for the total to be exact', () => {
  const perGram = customUnitPrice(pricePerBase(799.83, 1), 0.001)
  // Four decimals would have truncated this to 0.7998.
  assert.equal(perGram, 0.79983)
})

test('a fractionally priced product does not round to a zero unit price', () => {
  // A very cheap bulk product: Rs 0.40 per kilogram.
  const perGram = customUnitPrice(pricePerBase(0.4, 1), 0.001)
  assert.equal(perGram, 0.0004)
  assert.equal(lineTotal(perGram, 1000), 0.4)
})

test('repeated unit switching does not drift the total', () => {
  const perGram = customUnitPrice(pricePerBase(799.83, 1), 0.001)
  const perKg = customUnitPrice(pricePerBase(799.83, 1), 1)

  // kg → g → kg → g, each conversion keeping the amount of product constant.
  let quantity = 1
  let unitPrice = 799.83

  const toGrams = () => {
    quantity = Math.round(((quantity * 1) / 0.001 + Number.EPSILON) * 1e6) / 1e6
    unitPrice = perGram
  }
  const toKg = () => {
    quantity = Math.round(((quantity * 0.001) / 1 + Number.EPSILON) * 1e6) / 1e6
    unitPrice = perKg
  }

  toGrams()
  toKg()
  toGrams()
  toKg()

  assert.equal(quantity, 1, 'quantity returns to where it started')
  assert.equal(lineTotal(unitPrice, quantity), 799.83, 'the total never drifts')
})

test('stepping a fractional quantity does not accumulate float noise', () => {
  // A quantity typed as 1.1 and then stepped must not become
  // 1.2000000000000002, because the drifted value is what is posted to the
  // server as the stock movement.
  const roundQuantity = (v: number) => Math.round((v + Number.EPSILON) * 1e6) / 1e6

  let quantity = 1.1
  for (let i = 0; i < 5; i++) {
    quantity = roundQuantity(quantity + 0.1)
  }

  assert.equal(quantity, 1.6)
  assert.equal(String(quantity).includes('000000'), false)
})

test('multiple lines are summed without losing cents', () => {
  const lines = [
    { unitPrice: 799.83, quantity: 1 },      // 799.83
    { unitPrice: 0.79983, quantity: 1000 },  // 799.83 — the same product in grams
    { unitPrice: 33.333333, quantity: 3 },   // 99.999999
  ]

  const total = Math.round(
    lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0) * 100,
  ) / 100

  assert.equal(total, 1699.66)
})
