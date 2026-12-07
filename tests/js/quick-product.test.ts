import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapQuickProductResponse } from '../../resources/js/features/products/quick-product.ts'

/**
 * The payload the sheet posts and the response mapping the cart receives.
 * The authoritative server behaviour is covered by
 * tests/Feature/Products/InlineProductCreationTest.php; this pins the shape the
 * components rely on so a response-field rename breaks a test, not a till.
 */

function buildPayload(name: string, price: string, unitLabel = 'Piece') {
  return {
    name: name.trim(),
    base_unit_id: 'piece',
    track_inventory: true,
    selling_units: [
      { name: unitLabel, quantity: 1, sale_price: parseFloat(price) || 0, is_default: true },
    ],
  }
}

test('a name-only create sends no SKU, so the server derives one', () => {
  const payload = buildPayload('Fanta 500ml', '')
  assert.equal(payload.name, 'Fanta 500ml')
  assert.equal('sku' in payload, false)
})

test('the typed price lands on the default selling unit', () => {
  const payload = buildPayload('Fanta 500ml', '120')
  assert.equal(payload.selling_units[0].sale_price, 120)
  assert.equal(payload.selling_units[0].is_default, true)
})

test('a junk price becomes zero rather than NaN', () => {
  assert.equal(buildPayload('Widget', 'abc').selling_units[0].sale_price, 0)
  assert.equal(buildPayload('Widget', '').selling_units[0].sale_price, 0)
})

test('the response maps to a cart-ready record that keeps its selling units', () => {
  const units = [
    { id: 7, name: 'Piece', unit_id: 'piece', quantity: 1, sale_price: 120, is_default: false },
    { id: 8, name: 'Crate', unit_id: 'piece', quantity: 24, sale_price: 2400, is_default: true },
  ]

  const mapped = mapQuickProductResponse({
    id: 42,
    name: 'Fanta 500ml',
    sku: 'FAN-0001',
    base_unit_id: 'piece',
    default_purchase_cost: 90,
    selling_units: units,
  })

  assert.equal(mapped.id, '42')
  assert.equal(mapped.name, 'Fanta 500ml')
  assert.equal(mapped.sku, 'FAN-0001')
  assert.equal(mapped.baseUnitId, 'piece')
  assert.equal(mapped.salePrice, 2400)
  assert.equal(mapped.purchaseCost, 90)
  assert.deepEqual(mapped.sellingUnits, units)
  assert.equal(mapped.sellingUnits.some((unit) => unit.is_default), true)
})

test('a response with no default unit still yields a price', () => {
  const mapped = mapQuickProductResponse({
    id: 9,
    name: 'Widget',
    sku: 'W-1',
    base_unit_id: 'piece',
    selling_units: [{ id: 1, name: 'Piece', quantity: 1, sale_price: 55, is_default: false }],
  })

  assert.equal(mapped.salePrice, 55)
  assert.equal(mapped.purchaseCost, 0, 'absent cost becomes zero, not NaN')
})
