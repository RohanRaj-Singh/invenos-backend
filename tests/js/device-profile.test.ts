import { test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToString } from 'react-dom/server'
import {
  classifyDeviceProfile,
  PHONE_MAX_SHORT_SIDE,
  useDeviceProfile,
  type DeviceSignals,
} from '../../resources/js/features/mobile/useDeviceProfile.ts'

/** A desktop baseline; each case overrides only what it is about. */
function signals(overrides: Partial<DeviceSignals> = {}): DeviceSignals {
  return {
    width: 1280,
    height: 800,
    hasTouch: false,
    hasFinePointer: true,
    hasCoarsePointer: false,
    canHover: true,
    ...overrides,
  }
}

/** A phone/tablet primary-input profile: touch, no fine pointer. */
const touchPrimary = {
  hasTouch: true,
  hasFinePointer: false,
  hasCoarsePointer: true,
  canHover: false,
} satisfies Partial<DeviceSignals>

test('360x800 phone portrait classifies as phone', () => {
  const p = classifyDeviceProfile(signals({ width: 360, height: 800, ...touchPrimary }))
  assert.equal(p.category, 'phone')
  assert.equal(p.orientation, 'portrait')
  assert.equal(p.isPhone, true)
  assert.equal(p.isTouchPrimary, true)
})

test('390x844 phone portrait classifies as phone', () => {
  const p = classifyDeviceProfile(signals({ width: 390, height: 844, ...touchPrimary }))
  assert.equal(p.category, 'phone')
  assert.equal(p.isLandscape, false)
})

test('844x390 phone landscape stays a phone', () => {
  const p = classifyDeviceProfile(signals({ width: 844, height: 390, ...touchPrimary }))
  assert.equal(p.category, 'phone')
  assert.equal(p.orientation, 'landscape')
  assert.equal(p.isLandscape, true)
})

test('768x1024 tablet portrait classifies as tablet', () => {
  const p = classifyDeviceProfile(signals({ width: 768, height: 1024, ...touchPrimary }))
  assert.equal(p.category, 'tablet')
  assert.equal(p.isTablet, true)
})

test('1024x768 tablet landscape classifies as tablet', () => {
  const p = classifyDeviceProfile(signals({ width: 1024, height: 768, ...touchPrimary }))
  assert.equal(p.category, 'tablet')
  assert.equal(p.isLandscape, true)
})

test('1280x800 desktop classifies as desktop', () => {
  const p = classifyDeviceProfile(signals())
  assert.equal(p.category, 'desktop')
  assert.equal(p.isDesktop, true)
  assert.equal(p.isTouchPrimary, false)
})

test('1440x900 desktop classifies as desktop', () => {
  assert.equal(classifyDeviceProfile(signals({ width: 1440, height: 900 })).category, 'desktop')
})

test('touch-enabled desktop stays desktop but keeps touch capability', () => {
  const p = classifyDeviceProfile(signals({ hasTouch: true }))
  assert.equal(p.category, 'desktop')
  assert.equal(p.hasTouch, true)
  assert.equal(p.isPhone, false)
  assert.equal(p.isTouchPrimary, false)
})

test('hybrid coarse touch device is a tablet, not a phone', () => {
  const p = classifyDeviceProfile(
    signals({ width: 1024, height: 768, hasTouch: true, hasFinePointer: false, hasCoarsePointer: true, canHover: true }),
  )
  assert.equal(p.category, 'tablet')
  assert.equal(p.isTouchPrimary, true)
  assert.equal(p.canHover, true)
})

test('narrow desktop browser window is not a phone', () => {
  const p = classifyDeviceProfile(signals({ width: 500, height: 800 }))
  assert.equal(p.category, 'desktop')
})

test('resize transitions move through phone, tablet and desktop', () => {
  const sequence: DeviceSignals[] = [
    signals({ width: 360, height: 800, ...touchPrimary }),
    signals({ width: 844, height: 390, ...touchPrimary }),
    signals({ width: 768, height: 1024, ...touchPrimary }),
    signals({ width: 1024, height: 768, ...touchPrimary }),
    signals({ width: 1280, height: 800 }),
  ]
  assert.deepEqual(
    sequence.map((s) => classifyDeviceProfile(s).category),
    ['phone', 'phone', 'tablet', 'tablet', 'desktop'],
  )
})

test('orientation change keeps the phone category', () => {
  const portrait = classifyDeviceProfile(signals({ width: 390, height: 844, ...touchPrimary }))
  const landscape = classifyDeviceProfile(signals({ width: 844, height: 390, ...touchPrimary }))
  assert.equal(portrait.category, landscape.category)
  assert.notEqual(portrait.orientation, landscape.orientation)
})

test('shortest-side boundary: 599 is phone, 600 is tablet', () => {
  const below = classifyDeviceProfile(signals({ width: PHONE_MAX_SHORT_SIDE - 1, height: 900, ...touchPrimary }))
  const at = classifyDeviceProfile(signals({ width: PHONE_MAX_SHORT_SIDE, height: 900, ...touchPrimary }))
  assert.equal(below.category, 'phone')
  assert.equal(at.category, 'tablet')
})

test('width fallback applies only when no pointer capability is reported', () => {
  const noCapabilities = {
    hasTouch: false,
    hasFinePointer: false,
    hasCoarsePointer: false,
    canHover: false,
  } satisfies Partial<DeviceSignals>
  assert.equal(classifyDeviceProfile(signals({ width: 360, height: 800, ...noCapabilities })).category, 'phone')
  assert.equal(classifyDeviceProfile(signals({ width: 800, height: 900, ...noCapabilities })).category, 'tablet')
  assert.equal(classifyDeviceProfile(signals({ width: 1200, height: 800, ...noCapabilities })).category, 'desktop')
})

test('classification is deterministic and pure', () => {
  const input = signals({ width: 390, height: 844, ...touchPrimary })
  assert.deepEqual(classifyDeviceProfile(input), classifyDeviceProfile(input))
  assert.equal(typeof window, 'undefined', 'this test runs without a DOM, proving no window access')
  assert.equal(typeof useDeviceProfile, 'function')
})

test('server render uses the stable server snapshot', () => {
  function Probe() {
    const profile = useDeviceProfile()
    return React.createElement(
      'span',
      null,
      `${profile.category}:${profile.width}x${profile.height}:${profile.isTouchPrimary}`,
    )
  }

  // Two renders must agree: getServerSnapshot returns one memoized object, so
  // hydration never sees a different profile from the server markup.
  const first = renderToString(React.createElement(Probe))
  const second = renderToString(React.createElement(Probe))
  assert.equal(first, '<span>desktop:1024x768:false</span>')
  assert.equal(second, first)
})
