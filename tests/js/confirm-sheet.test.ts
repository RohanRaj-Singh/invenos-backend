import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  canRunConfirm,
  resolveConfirmPresentation,
  runConfirmAction,
} from '../../resources/js/features/mobile/confirm-sheet-core.ts'

test('phone uses the sheet; tablet and desktop use the dialog', () => {
  assert.equal(resolveConfirmPresentation({ isPhone: true }), 'sheet')
  assert.equal(resolveConfirmPresentation({ isPhone: false }), 'dialog')
})

test('a confirmation runs only when idle and enabled', () => {
  const base = { pending: false, loading: false, disabled: false }
  assert.equal(canRunConfirm(base), true)
  assert.equal(canRunConfirm({ ...base, pending: true }), false)
  assert.equal(canRunConfirm({ ...base, loading: true }), false)
  assert.equal(canRunConfirm({ ...base, disabled: true }), false)
})

test('synchronous action reports success and toggles pending', async () => {
  const events: string[] = []
  const outcome = await runConfirmAction(() => { events.push('action') }, {
    onPending: (pending) => events.push(`pending:${pending}`),
    onSuccess: () => events.push('success'),
    onError: () => events.push('error'),
  })

  assert.equal(outcome, 'success')
  assert.deepEqual(events, ['pending:true', 'action', 'success', 'pending:false'])
})

test('asynchronous action waits for resolution before succeeding', async () => {
  const events: string[] = []
  let resolveAction: () => void = () => {}
  const action = new Promise<void>((resolve) => { resolveAction = resolve })

  const running = runConfirmAction(() => action, {
    onPending: (pending) => events.push(`pending:${pending}`),
    onSuccess: () => events.push('success'),
    onError: () => events.push('error'),
  })

  assert.deepEqual(events, ['pending:true'])
  resolveAction()
  assert.equal(await running, 'success')
  assert.deepEqual(events, ['pending:true', 'success', 'pending:false'])
})

test('a rejection reaches onError and never reports success', async () => {
  const failure = new Error('nope')
  const events: string[] = []
  let received: unknown = null

  const outcome = await runConfirmAction(async () => { throw failure }, {
    onPending: (pending) => events.push(`pending:${pending}`),
    onSuccess: () => events.push('success'),
    onError: (error) => { received = error; events.push('error') },
  })

  assert.equal(outcome, 'error')
  assert.equal(received, failure)
  assert.deepEqual(events, ['pending:true', 'error', 'pending:false'])
})

test('a synchronous throw is handled like a rejection', async () => {
  const outcome = await runConfirmAction(() => { throw new Error('sync') }, {
    onPending: () => {},
    onSuccess: () => {},
    onError: () => {},
  })
  assert.equal(outcome, 'error')
})
