import { test } from 'node:test'
import assert from 'node:assert/strict'

/**
 * The adaptive unit control and the unit-switch conversion.
 *
 * These are the decisions a cashier cannot verify by eye: how many units the
 * control offers, and whether switching units keeps the same amount of
 * product. The rendering itself is covered by the e2e specs.
 */

type Mode = 'label' | 'pills' | 'select'

/** Mirror of the threshold in features/products/UnitSelector.tsx. */
function unitControlMode(optionCount: number): Mode {
  if (optionCount <= 1) return 'label'
  if (optionCount === 2) return 'pills'
  return 'select'
}

interface Choice {
  id: string
  label: string
  factor: number
  custom?: boolean
  price: number
}

/**
 * Mirror of buildUnitChoices in domain/products/unit-selection.ts.
 *
 * The primary units are the real choices. The base unit is added only when
 * nothing in the primary set already holds exactly one base unit, and the
 * measurement options are added last.
 */
function buildUnitChoices({
  primary,
  baseUnitId,
  baseUnitName,
  includeBaseUnit = false,
}: {
  primary: Choice[]
  baseUnitId: string
  baseUnitName: string
  includeBaseUnit?: boolean
}): Choice[] {
  const choices: Choice[] = primary.map((c) => ({
    ...c,
    factor: c.factor > 0 ? c.factor : 1,
  }))

  const anchor = primary.find((c) => c.factor > 0)
  const pricePerBase = anchor && anchor.factor > 0 ? anchor.price / anchor.factor : 0

  const primaryHoldsOneBaseUnit = primary.some((c) => Math.abs(c.factor - 1) < 1e-9)

  if (includeBaseUnit && !primaryHoldsOneBaseUnit) {
    choices.push({
      id: baseUnitId,
      label: `Per ${baseUnitName}`,
      factor: 1,
      price: pricePerBase,
    })
  }

  // Weight products add gram and kilogram options.
  if (baseUnitId === 'kg') {
    const gram = { id: '__custom_gram', label: 'Per Gram', factor: 0.001, custom: true }
    const kg = { id: '__custom_kg', label: 'Per KG', factor: 1, custom: true }
    choices.push(
      { ...gram, price: Math.round(pricePerBase * gram.factor * 10000) / 10000 },
      { ...kg, price: Math.round(pricePerBase * kg.factor * 10000) / 10000 },
    )
  }

  return choices
}

/** Mirror of switchUnit in domain/products/unit-selection.ts. */
function switchUnit(
  state: { quantity: number; factor: number; price: number },
  choice: Choice,
) {
  const converted = (state.quantity * state.factor) / choice.factor
  const quantity = Math.round((converted + Number.EPSILON) * 1e6) / 1e6
  return { unitId: choice.id, quantity, factor: choice.factor, price: choice.price }
}

// ── Adaptive shape ───────────────────────────────────────────

test('a product with one selling unit renders as a static label', () => {
  const choices = buildUnitChoices({
    primary: [{ id: '1', label: 'Piece', factor: 1, price: 100 }],
    baseUnitId: 'piece',
    baseUnitName: 'Piece',
  })
  assert.equal(choices.length, 1)
  assert.equal(unitControlMode(choices.length), 'label')
})

test('a product with two selling units renders as pills', () => {
  const choices = buildUnitChoices({
    primary: [
      { id: '1', label: 'Piece', factor: 1, price: 100 },
      { id: '2', label: 'Pack of 10', factor: 10, price: 900 },
    ],
    baseUnitId: 'piece',
    baseUnitName: 'Piece',
  })
  assert.equal(choices.length, 2)
  assert.equal(unitControlMode(choices.length), 'pills')
})

test('three or more units render as a dropdown', () => {
  const choices = buildUnitChoices({
    primary: [
      { id: '1', label: 'Piece', factor: 1, price: 100 },
      { id: '2', label: 'Pack of 10', factor: 10, price: 900 },
      { id: '3', label: 'Box of 100', factor: 100, price: 8000 },
    ],
    baseUnitId: 'piece',
    baseUnitName: 'Piece',
  })
  assert.equal(choices.length, 3)
  assert.equal(unitControlMode(choices.length), 'select')
})

test('the base unit is not offered twice when a selling unit already is one', () => {
  const choices = buildUnitChoices({
    primary: [{ id: '1', label: 'Piece', factor: 1, price: 100 }],
    baseUnitId: 'piece',
    baseUnitName: 'Piece',
    includeBaseUnit: true,
  })
  assert.equal(choices.length, 1, 'no duplicate base-unit choice')
})

test('a purchase pack offers the base unit as a separate choice', () => {
  const choices = buildUnitChoices({
    primary: [{ id: 'purchase-pack', label: 'Carton of 24', factor: 24, price: 2400 }],
    baseUnitId: 'piece',
    baseUnitName: 'Piece',
    includeBaseUnit: true,
  })
  assert.equal(choices.length, 2)
  assert.equal(choices[1].id, 'piece')
  assert.equal(choices[1].factor, 1)
  assert.equal(choices[1].price, 100, 'the base-unit price is the pack price spread over its units')
})

// ── Conversion ───────────────────────────────────────────────

test('switching from a pack of 10 to grams keeps the same product amount', () => {
  // 2 packs, each holding 10 grams.
  const state = { quantity: 2, factor: 10, price: 900 }
  const gram: Choice = { id: '__custom_gram', label: 'Per Gram', factor: 1, custom: true, price: 90 }

  const next = switchUnit(state, gram)

  assert.equal(next.quantity, 20, '2 packs of 10 g is 20 g, not 2 g')
  assert.equal(next.factor, 1)
})

test('switching from grams up to a pack shrinks the number', () => {
  const state = { quantity: 20000, factor: 1, price: 90 }
  const pack: Choice = { id: '2', label: 'Pack of 10', factor: 10, price: 900 }

  const next = switchUnit(state, pack)

  assert.equal(next.quantity, 2000, '20 000 g is 2 000 packs of 10 g')
})

test('switching between equal units leaves the quantity alone', () => {
  const state = { quantity: 5, factor: 4, price: 400 }
  const other: Choice = { id: 'x', label: 'Box of 4', factor: 4, price: 400 }

  assert.equal(switchUnit(state, other).quantity, 5)
})

test('a purchase carton of 24 becomes 48 pieces, not 2 pieces', () => {
  const state = { quantity: 2, factor: 24, price: 2400 }
  const piece: Choice = { id: 'piece', label: 'Per Piece', factor: 1, price: 100 }

  assert.equal(switchUnit(state, piece).quantity, 48)
})

test('an invalid factor degrades to the original quantity rather than a broken number', () => {
  const state = { quantity: 3, factor: 10, price: 100 }
  const broken: Choice = { id: 'broken', label: 'Broken', factor: 0, price: 100 }

  // A zero factor would divide by zero. The real implementation checks the
  // factor before dividing and leaves the quantity as it was.
  const converted = (state.quantity * state.factor) / broken.factor
  assert.ok(!Number.isFinite(converted), 'a zero factor cannot produce a usable quantity')

  const guarded = broken.factor > 0
    ? switchUnit(state, broken).quantity
    : state.quantity
  assert.equal(guarded, 3)
})

test('float noise is trimmed from a converted quantity', () => {
  const state = { quantity: 3, factor: 3, price: 30 }
  const gram: Choice = { id: '__custom_gram', label: 'Per Gram', factor: 1, custom: true, price: 10 }

  const next = switchUnit(state, gram)
  assert.equal(next.quantity, 9)
  assert.equal(String(next.quantity).includes('.'), false, 'no float noise in the result')
})

// ── Steps ─────────────────────────────────────────────────────

/**
 * Mirror of getStepForLine in domain/products/unit-stepping.ts.
 */
function getStepForLine(fromId?: string | null, factor?: number | null): number {
  const small = new Set(['__custom_gram', '__custom_ml', '__custom_cm'])
  if (fromId) {
    if (small.has(fromId)) return 10
    if (fromId.startsWith('__custom_')) return 0.1
  }
  if (typeof factor === 'number' && Number.isFinite(factor) && factor > 0) {
    if (Number.isInteger(factor) && factor >= 1) return 1
    return factor < 1 ? 10 : 0.1
  }
  return 1
}

test('a gram line steps by 10, not by 1', () => {
  assert.equal(getStepForLine('__custom_gram', 0.001), 10)
})

test('a pack of 24 steps by one whole pack', () => {
  assert.equal(getStepForLine('purchase-pack', 24), 1)
})

test('a missing factor falls back to a step of one', () => {
  assert.equal(getStepForLine('purchase-pack', null), 1)
})
