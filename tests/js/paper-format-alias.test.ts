import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canonicalPaperId } from '../../resources/js/features/printing/settings/types.ts'

const registry = {
  a4: { id: 'a4' },
  'thermal-58': { id: 'thermal-58' },
  'thermal-80': { id: 'thermal-80' },
  'thermal-2in': { id: 'thermal-2in', aliasOf: 'thermal-58' },
  'thermal-3in': { id: 'thermal-3in', aliasOf: 'thermal-80' },
}

test('a 2-inch profile selects the 58 mm card', () => {
  assert.equal(canonicalPaperId('thermal-2in', registry), 'thermal-58')
})

test('a 3-inch profile selects the 80 mm card', () => {
  assert.equal(canonicalPaperId('thermal-3in', registry), 'thermal-80')
})

test('canonical and non-thermal formats are unchanged', () => {
  assert.equal(canonicalPaperId('thermal-58', registry), 'thermal-58')
  assert.equal(canonicalPaperId('thermal-80', registry), 'thermal-80')
  assert.equal(canonicalPaperId('a4', registry), 'a4')
  assert.equal(canonicalPaperId('custom', registry), 'custom')
})
