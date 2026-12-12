import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emptyFieldValues,
  fieldValuesFromProfile,
  lineTotalPreview,
  orderPreview,
  snapshotToFieldValues,
  toMeasurementRows,
} from '../../resources/js/features/stitching/measurements.ts'
import type { MeasurementField, MeasurementSnapshotRow } from '../../resources/js/features/stitching/types.ts'

const fields: MeasurementField[] = [
  { id: 1, code: 'chest', label: 'Chest', unit: 'in', is_required: true, sort_order: 0 },
  { id: 2, code: 'waist', label: 'Waist', unit: 'in', is_required: false, sort_order: 1 },
]

test('a saved profile pre-fills values by stable code', () => {
  const values = fieldValuesFromProfile(fields, { chest: '40.5' })

  assert.equal(values[1], '40.5')
  assert.equal(values[2], '')
})

test('an order snapshot maps back onto the current field ids by code', () => {
  const snapshot: MeasurementSnapshotRow[] = [
    { field_id: 9, code: 'chest', label: 'Chest (old)', unit: 'in', value: '41' },
    { field_id: 8, code: 'retired_field', label: 'Retired', unit: 'in', value: '3' },
  ]

  const values = snapshotToFieldValues(fields, snapshot)

  assert.equal(values[1], '41')
  assert.equal(values[2], '')
  assert.equal(Object.keys(values).length, 2)
})

test('submitted rows keep field order and drop blank inputs', () => {
  const rows = toMeasurementRows(fields, { 2: '34', 1: '' })

  assert.deepEqual(rows, [{ field_id: 2, value: '34' }])
})

test('empty values start from the field schema', () => {
  assert.deepEqual(emptyFieldValues(fields), { 1: '', 2: '' })
})

test('the line preview applies quantity, extras and discount', () => {
  assert.equal(lineTotalPreview(2, '1000', '100', '50'), 2050)
})

test('the order preview sums lines without float drift', () => {
  const preview = orderPreview(
    [
      { quantity: 1, unit_price: '0.1', additional_charges: '0', discount_amount: '0' },
      { quantity: 1, unit_price: '0.2', additional_charges: '0', discount_amount: '0' },
    ],
    '10',
    '0.3',
  )

  assert.equal(preview.stitching, 0.3)
  assert.equal(preview.total, 10)
})

test('the preview can go negative; the backend is the one that rejects it', () => {
  const preview = orderPreview(
    [{ quantity: 1, unit_price: '100', additional_charges: '0', discount_amount: '0' }],
    '0',
    '150',
  )

  assert.equal(preview.total, -50)
})

test('an order-level stitching override replaces the garment sum in the preview', () => {
  const items = [
    { quantity: 1, unit_price: '1500', additional_charges: '0', discount_amount: '0' },
    { quantity: 2, unit_price: '500', additional_charges: '100', discount_amount: '0' },
  ]

  const automatic = orderPreview(items, '200', '100')
  assert.equal(automatic.stitching, 2600)
  assert.equal(automatic.lineSum, 2600)
  assert.equal(automatic.total, 2700)

  const negotiated = orderPreview(items, '200', '100', '2400')
  assert.equal(negotiated.stitching, 2400)
  assert.equal(negotiated.lineSum, 2600)
  assert.equal(negotiated.total, 2500)
})

test('a blank or invalid override falls back to the garment sum', () => {
  const items = [{ quantity: 1, unit_price: '1000', additional_charges: '0', discount_amount: '0' }]

  assert.equal(orderPreview(items, '0', '0', '').stitching, 1000)
  assert.equal(orderPreview(items, '0', '0', '   ').stitching, 1000)
  assert.equal(orderPreview(items, '0', '0', null).stitching, 1000)
  assert.equal(orderPreview(items, '0', '0', '2500').stitching, 2500)
  assert.equal(orderPreview(items, '0', '0', '0').stitching, 0)
})
