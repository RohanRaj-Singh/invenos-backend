import { test } from 'node:test'
import assert from 'node:assert/strict'
import { grantsAction } from '../../resources/js/features/auth/permission-match.ts'

test('an exact action name is granted', () => {
  assert.equal(grantsAction({ view: true }, 'view'), true)
})

test('snake_case input finds the legacy camelCase key', () => {
  assert.equal(grantsAction({ viewFinancial: true }, 'view_financial'), true)
  assert.equal(grantsAction({ printInvoice: true }, 'print_invoice'), true)
})

test('camelCase input finds a snake_case key', () => {
  assert.equal(grantsAction({ view_financial: true }, 'viewFinancial'), true)
})

test('a missing or false action is never granted', () => {
  assert.equal(grantsAction({ viewFinancial: false }, 'view_financial'), false)
  assert.equal(grantsAction({ view: true }, 'manage'), false)
  assert.equal(grantsAction(undefined, 'view'), false)
})

test('single-word actions are unaffected', () => {
  assert.equal(grantsAction({ view: true, create: false }, 'create'), false)
})
