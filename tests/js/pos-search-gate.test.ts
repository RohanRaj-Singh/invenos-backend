import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createLatestRequest } from '../../resources/js/features/pos/product-search.ts'

test('a newer search supersedes and aborts the previous one', () => {
  const gate = createLatestRequest()

  const first = gate.begin()
  const second = gate.begin()

  assert.equal(first.isLatest(), false)
  assert.equal(first.signal.aborted, true)
  assert.equal(second.isLatest(), true)
  assert.equal(second.signal.aborted, false)
})

test('cancelling aborts the current request', () => {
  const gate = createLatestRequest()
  const request = gate.begin()

  gate.cancel()

  assert.equal(request.signal.aborted, true)
})

test('an older request cannot become latest again', () => {
  const gate = createLatestRequest()
  const first = gate.begin()
  gate.begin()

  assert.equal(first.isLatest(), false)
})
