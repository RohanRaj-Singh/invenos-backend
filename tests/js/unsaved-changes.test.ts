import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createDiscardController,
  shouldProtectNavigation,
} from '../../resources/js/features/mobile/unsaved-changes-core.ts'

test('only dirty, enabled GET navigation is protected', () => {
  const base = { enabled: true, dirty: true, method: 'get' }
  assert.equal(shouldProtectNavigation(base), true)
  assert.equal(shouldProtectNavigation({ ...base, method: 'GET' }), true)
  assert.equal(shouldProtectNavigation({ ...base, method: 'post' }), false)
  assert.equal(shouldProtectNavigation({ ...base, method: 'put' }), false)
  assert.equal(shouldProtectNavigation({ ...base, method: 'delete' }), false)
  assert.equal(shouldProtectNavigation({ ...base, dirty: false }), false)
  assert.equal(shouldProtectNavigation({ ...base, enabled: false }), false)
})

test('a clean controller has nothing pending', () => {
  const controller = createDiscardController()
  assert.equal(controller.hasPending(), false)
  assert.equal(controller.confirm(), false)
  controller.cancel()
  assert.equal(controller.hasPending(), false)
})

test('a second request is ignored while one is pending', () => {
  const controller = createDiscardController()
  const ran: string[] = []

  assert.equal(controller.request(() => ran.push('first')), true)
  assert.equal(controller.request(() => ran.push('second')), false)
  assert.equal(controller.hasPending(), true)

  assert.equal(controller.confirm(), true)
  assert.deepEqual(ran, ['first'])
  assert.equal(controller.hasPending(), false)
})

test('confirm runs the pending action exactly once', () => {
  const controller = createDiscardController()
  let calls = 0

  controller.request(() => { calls += 1 })
  assert.equal(controller.confirm(), true)
  assert.equal(controller.confirm(), false)
  assert.equal(calls, 1)
})

test('cancel drops the pending action without running it', () => {
  const controller = createDiscardController()
  let calls = 0

  controller.request(() => { calls += 1 })
  controller.cancel()
  assert.equal(controller.hasPending(), false)
  assert.equal(controller.confirm(), false)
  assert.equal(calls, 0)
})

test('a new request is accepted after confirm or cancel', () => {
  const controller = createDiscardController()
  const ran: string[] = []

  controller.request(() => ran.push('a'))
  controller.confirm()
  controller.request(() => ran.push('b'))
  controller.confirm()
  controller.request(() => ran.push('c'))
  controller.cancel()
  controller.request(() => ran.push('d'))
  controller.confirm()

  assert.deepEqual(ran, ['a', 'b', 'd'])
})

test('async actions are invoked, not awaited by the controller', () => {
  const controller = createDiscardController()
  let started = false

  controller.request(async () => {
    started = true
  })
  controller.confirm()

  assert.equal(started, true)
})
