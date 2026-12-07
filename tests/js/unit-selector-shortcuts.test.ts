import { test } from 'node:test'
import assert from 'node:assert/strict'

/**
 * The adaptive selector threshold and the shortcut guard rules are pure
 * decisions, pinned here. Rendering itself is covered by the e2e specs.
 */

type Mode = 'label' | 'pills' | 'select'

function unitControlMode(optionCount: number): Mode {
  if (optionCount <= 1) return 'label'
  if (optionCount === 2) return 'pills'
  return 'select'
}

test('no unit or a single unit renders as plain text', () => {
  assert.equal(unitControlMode(0), 'label')
  assert.equal(unitControlMode(1), 'label')
})

test('two units render as pills, three or more as a select', () => {
  assert.equal(unitControlMode(2), 'pills')
  assert.equal(unitControlMode(3), 'select')
  assert.equal(unitControlMode(5), 'select')
})

/** Mirror of isTextEntryTarget in useKeyboardShortcuts. */
function isTextEntry(tag: string, contentEditable = false): boolean {
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return contentEditable
}

/** Mirror of the guard for a global shortcut. */
function shortcutAllowed(
  key: string,
  opts: { tag: string; surfaceOpen: boolean; contentEditable?: boolean },
): boolean {
  const inText = isTextEntry(opts.tag, opts.contentEditable)

  if (['F2', 'F3', 'F4', 'F9'].includes(key)) {
    if (opts.surfaceOpen) return false
    if (inText && key !== 'F9') return false
    return true
  }

  if (key === 'Ctrl+Enter') {
    return !opts.surfaceOpen
  }

  return false
}

/**
 * Mirror of hasOpenSurface in useKeyboardShortcuts.
 *
 * The dialogs are built on Base UI, which publishes the open state as
 * `data-open`. The old check looked for `data-state="open"`, an attribute this
 * codebase never produced, so the guard never engaged and a shortcut could
 * fire from inside an open dialog.
 */
function hasOpenSurface(documentHtml: string): boolean {
  return (
    /role="dialog"[^>]*data-open/.test(documentHtml) ||
    /role="alertdialog"[^>]*data-open/.test(documentHtml) ||
    /role="dialog"[^>]*data-state="open"/.test(documentHtml) ||
    /role="alertdialog"[^>]*data-state="open"/.test(documentHtml)
  )
}

test('a Base UI dialog is detected as an open surface', () => {
  const html = '<div role="dialog" data-open="" class="popup">content</div>'
  assert.equal(hasOpenSurface(html), true)
})

test('a Radix-style dialog is still detected as an open surface', () => {
  const html = '<div role="dialog" data-state="open">content</div>'
  assert.equal(hasOpenSurface(html), true)
})

test('a closed dialog is not an open surface', () => {
  const html = '<div role="dialog" data-closed="">content</div>'
  assert.equal(hasOpenSurface(html), false)
})

test('a page with no overlay is not an open surface', () => {
  assert.equal(hasOpenSurface('<main><table></table></main>'), false)
})

test('Ctrl+Enter does not fire while a dialog is open', () => {
  assert.equal(shortcutAllowed('Ctrl+Enter', { tag: 'BODY', surfaceOpen: true }), false)
  assert.equal(shortcutAllowed('Ctrl+Enter', { tag: 'BODY', surfaceOpen: false }), true)
})

test('focus shortcuts are inert while the operator is typing', () => {
  // F2 must not yank focus out of the amount field mid-payment.
  assert.equal(shortcutAllowed('F2', { tag: 'INPUT', surfaceOpen: false }), false)
  assert.equal(shortcutAllowed('F3', { tag: 'TEXTAREA', surfaceOpen: false }), false)
  assert.equal(shortcutAllowed('F2', { tag: 'BODY', surfaceOpen: false }), true)
})

test('F9 may still open payment from an input', () => {
  assert.equal(shortcutAllowed('F9', { tag: 'INPUT', surfaceOpen: false }), true)
})

test('no global shortcut fires over an open sheet', () => {
  for (const key of ['F2', 'F3', 'F4', 'F9', 'Ctrl+Enter']) {
    assert.equal(shortcutAllowed(key, { tag: 'BODY', surfaceOpen: true }), false, key)
  }
})

test('contenteditable counts as text entry', () => {
  assert.equal(isTextEntry('DIV', true), true)
  assert.equal(isTextEntry('DIV', false), false)
})
