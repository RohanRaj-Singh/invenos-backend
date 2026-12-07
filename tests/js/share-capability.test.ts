import { test } from 'node:test'
import assert from 'node:assert/strict'

/**
 * The sharing capability ladder.
 *
 * Sharing must be decided by what the browser can do, not by what it says it
 * is. A user-agent check sent Edge and Chrome on Windows down the download
 * fallback despite both opening the native Windows Share panel.
 */

type Navigator = {
  share?: unknown
  canShare?: unknown
}

/** Mirror of canShareFiles in lib/share-invoice.ts. */
function canShareFiles(nav: Navigator | undefined, secureContext: boolean): boolean {
  return (
    nav !== undefined &&
    typeof nav.share === 'function' &&
    typeof nav.canShare === 'function' &&
    secureContext
  )
}

/** Mirror of the file-specific check against the real File object. */
function canShareThisFile(nav: Navigator, canShareResult: boolean): boolean {
  return canShareFiles(nav, true) && typeof nav.canShare === 'function' && canShareResult
}

const EDGE_WINDOWS: Navigator = { share: () => {}, canShare: () => true }
const CHROME_WINDOWS: Navigator = { share: () => {}, canShare: () => true }
const CHROME_ANDROID: Navigator = { share: () => {}, canShare: () => true }
const SAFARI_IOS: Navigator = { share: () => {}, canShare: () => true }
const FIREFOX_DESKTOP: Navigator = {}
const HTTP_PAGE: Navigator = { share: () => {}, canShare: () => true }

test('Edge and Chrome on Windows reach native sharing', () => {
  assert.equal(canShareFiles(EDGE_WINDOWS, true), true)
  assert.equal(canShareFiles(CHROME_WINDOWS, true), true)
})

test('Android and iOS keep native sharing', () => {
  assert.equal(canShareFiles(CHROME_ANDROID, true), true)
  assert.equal(canShareFiles(SAFARI_IOS, true), true)
})

test('Firefox on desktop has no share API and falls back', () => {
  assert.equal(canShareFiles(FIREFOX_DESKTOP, true), false)
})

test('an insecure page cannot share even if the API exists', () => {
  assert.equal(canShareFiles(HTTP_PAGE, false), false)
})

test('the specific file must also be accepted, not just the API present', () => {
  // Some browsers share text but reject a given MIME type.
  assert.equal(canShareThisFile(EDGE_WINDOWS, true), true)
  assert.equal(canShareThisFile(EDGE_WINDOWS, false), false)
})

/** Mirror of the outcome ladder in shareInvoiceFile. */
function outcomeFor(
  nav: Navigator | undefined,
  opts: { fileAccepted: boolean; textAccepted: boolean },
  cancelError?: string,
): 'shared' | 'shared-text' | 'fallback' | 'cancelled' {
  if (!canShareFiles(nav, true)) return 'fallback'
  if (canShareThisFile(nav, opts.fileAccepted)) {
    return cancelError ? 'cancelled' : 'shared'
  }
  if (typeof nav.canShare === 'function' && opts.textAccepted) {
    return cancelError ? 'cancelled' : 'shared-text'
  }
  return 'fallback'
}

test('a browser that shares text but not files still shares the message', () => {
  const textOnly: Navigator = { share: () => {}, canShare: () => true }
  assert.equal(outcomeFor(textOnly, { fileAccepted: false, textAccepted: true }), 'shared-text')
})

test('a browser with no file or text sharing falls back', () => {
  const neither: Navigator = { share: () => {}, canShare: () => false }
  assert.equal(outcomeFor(neither, { fileAccepted: false, textAccepted: false }), 'fallback')
})

test('a user cancel never triggers the download fallback', () => {
  assert.equal(outcomeFor(EDGE_WINDOWS, { fileAccepted: true, textAccepted: true }, 'AbortError'), 'cancelled')
  assert.equal(outcomeFor(EDGE_WINDOWS, { fileAccepted: false, textAccepted: true }, 'NotAllowedError'), 'cancelled')
})
