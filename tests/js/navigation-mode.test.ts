import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  resolveNavigationMode,
  TABLET_SIDEBAR_MIN_SHORT_SIDE,
} from '../../resources/js/layouts/navigation-mode-core.ts'

function device(overrides: Record<string, unknown> = {}) {
  return {
    isPhone: false,
    isTablet: false,
    isDesktop: false,
    width: 1280,
    height: 800,
    ...overrides,
  } as Parameters<typeof resolveNavigationMode>[0]
}

function workflow(overrides: Record<string, unknown> = {}) {
  return {
    hideBottomNav: false,
    ownsBottomInset: false,
    ...overrides,
  } as Parameters<typeof resolveNavigationMode>[1]
}

test('phone portrait and landscape keep bottom navigation', () => {
  const portrait = resolveNavigationMode(device({ isPhone: true, width: 360, height: 800 }), null)
  const landscape = resolveNavigationMode(device({ isPhone: true, width: 844, height: 390 }), null)
  assert.deepEqual(portrait, { bottomNav: true, sidebar: false, safeArea: false })
  assert.deepEqual(landscape, { bottomNav: true, sidebar: false, safeArea: false })
})

test('rotating a small tablet does not switch navigation', () => {
  const portrait = resolveNavigationMode(device({ isTablet: true, width: 768, height: 1024 }), null)
  const landscape = resolveNavigationMode(device({ isTablet: true, width: 1024, height: 768 }), null)

  assert.deepEqual(portrait, landscape)
  assert.equal(portrait.bottomNav, true)
  assert.equal(portrait.sidebar, false)
})

test('a large tablet uses the sidebar in both orientations', () => {
  const portrait = resolveNavigationMode(device({ isTablet: true, width: 1024, height: 1366 }), null)
  const landscape = resolveNavigationMode(device({ isTablet: true, width: 1366, height: 1024 }), null)

  assert.deepEqual(portrait, landscape)
  assert.equal(portrait.sidebar, true)
  assert.equal(portrait.bottomNav, false)
  assert.equal(TABLET_SIDEBAR_MIN_SHORT_SIDE, 1024)
})

test('desktop stays on the sidebar at any width', () => {
  for (const [width, height] of [[1280, 800], [1440, 900], [500, 800]]) {
    assert.deepEqual(
      resolveNavigationMode(device({ isDesktop: true, width, height }), null),
      { bottomNav: false, sidebar: true, safeArea: false },
    )
  }
})

test('focused POS hides navigation and owns the safe area', () => {
  const mode = resolveNavigationMode(
    device({ isPhone: true, width: 360, height: 800 }),
    workflow({ hideBottomNav: true, ownsBottomInset: true }),
  )
  assert.deepEqual(mode, { bottomNav: false, sidebar: false, safeArea: false })
})

test('focused in-flow workflow hides navigation and the shell owns the safe area', () => {
  const mode = resolveNavigationMode(
    device({ isPhone: true, width: 360, height: 800 }),
    workflow({ hideBottomNav: true, ownsBottomInset: false }),
  )
  assert.deepEqual(mode, { bottomNav: false, sidebar: false, safeArea: true })
})

test('Purchase Bill is an explicit navigation exception today', () => {
  const mode = resolveNavigationMode(
    device({ isPhone: true, width: 360, height: 800 }),
    workflow({ hideBottomNav: false }),
  )
  assert.equal(mode.bottomNav, true)
  assert.equal(mode.safeArea, false)
})

test('ownsBottomInset changes only safe-area ownership, never navigation visibility', () => {
  const owns = resolveNavigationMode(
    device({ isPhone: true, width: 360, height: 800 }),
    workflow({ hideBottomNav: true, ownsBottomInset: true }),
  )
  const doesNotOwn = resolveNavigationMode(
    device({ isPhone: true, width: 360, height: 800 }),
    workflow({ hideBottomNav: true, ownsBottomInset: false }),
  )

  assert.equal(owns.bottomNav, doesNotOwn.bottomNav)
  assert.equal(owns.sidebar, doesNotOwn.sidebar)
  assert.notEqual(owns.safeArea, doesNotOwn.safeArea)
})
