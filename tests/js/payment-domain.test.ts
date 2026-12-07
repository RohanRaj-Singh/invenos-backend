import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeTenderSummary,
  parseTendered,
  resolveTendered,
} from '../../resources/js/domain/transactions/payment-domain.ts'

test('exact payment settles the bill with no change', () => {
  const s = computeTenderSummary(8000, 8000)
  assert.deepEqual(s, { received: 8000, applied: 8000, change: 0, advance: 0, outstanding: 0 })
})

test('overpayment returns change and never inflates the applied amount', () => {
  const s = computeTenderSummary(10000, 8000)
  assert.equal(s.applied, 8000, 'only the bill total settles')
  assert.equal(s.change, 2000)
  assert.equal(s.advance, 0)
  assert.equal(s.outstanding, 0)
})

test('partial payment leaves an outstanding balance', () => {
  const s = computeTenderSummary(5000, 8000)
  assert.equal(s.applied, 5000)
  assert.equal(s.change, 0)
  assert.equal(s.outstanding, 3000)
})

test('the four numbers are always internally consistent', () => {
  for (const [received, total] of [[0, 100], [50, 100], [100, 100], [150, 100], [0, 0]]) {
    const s = computeTenderSummary(received, total)
    assert.equal(s.applied, Math.min(received, total), 'applied is capped at the total')
    assert.equal(s.received, s.applied + s.change, 'received splits into applied + change')
    assert.equal(s.outstanding + s.applied, total, 'total splits into applied + outstanding')
  }
})

test('the excess is either change or an advance, never both', () => {
  const asChange = computeTenderSummary(10000, 8000, 'change')
  assert.equal(asChange.change, 2000)
  assert.equal(asChange.advance, 0)

  const asAdvance = computeTenderSummary(10000, 8000, 'advance')
  assert.equal(asAdvance.advance, 2000)
  assert.equal(asAdvance.change, 0, 'nothing is handed back when it is held on account')
})

test('an advance never settles more of the bill than the bill is worth', () => {
  const s = computeTenderSummary(10000, 8000, 'advance')
  assert.equal(s.applied, 8000, 'the invoice is settled by the bill total alone')
  assert.equal(s.outstanding, 0)
})

test('an advance is only possible when there is an excess', () => {
  const s = computeTenderSummary(8000, 8000, 'advance')
  assert.equal(s.advance, 0, 'an exact payment has nothing to hold')
  assert.equal(s.change, 0)
})

test('a blank amount means exactly the bill, on every surface', () => {
  // Blank is the fast path for "they paid the total", not a credit sale.
  assert.equal(resolveTendered('', 8000), 8000)
  assert.equal(resolveTendered('   ', 8000), 8000)
  assert.equal(resolveTendered(null, 8000), 8000)
  assert.equal(resolveTendered(undefined, 8000), 8000)
})

test('a deliberate zero stays zero because it is the credit action', () => {
  assert.equal(resolveTendered('0', 8000), 0)
  assert.equal(resolveTendered(0, 8000), 0)

  const s = computeTenderSummary(resolveTendered('0', 8000), 8000)
  assert.equal(s.outstanding, 8000, 'zero received must leave the whole bill owed')
  assert.equal(s.change, 0)
})

test('a typed amount is never replaced by the total', () => {
  assert.equal(resolveTendered('5000', 8000), 5000)
  assert.equal(resolveTendered('12000', 8000), 12000)
})

test('parseTendered rejects junk instead of producing NaN', () => {
  assert.equal(parseTendered('abc'), 0)
  assert.equal(parseTendered('-500'), 0)
  assert.equal(parseTendered('1000.555'), 1000.56)
})

test('floating point noise does not leak into money', () => {
  const s = computeTenderSummary(0.1 + 0.2, 0.3)
  assert.equal(s.outstanding, 0)
  assert.equal(s.change, 0)
})
