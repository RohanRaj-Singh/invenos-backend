import { useSyncExternalStore } from 'react'

export type DeviceCategory = 'phone' | 'tablet' | 'desktop'
export type DeviceOrientation = 'portrait' | 'landscape'

/** Raw capabilities read from the browser. Kept separate so classification is pure. */
export interface DeviceSignals {
  width: number
  height: number
  hasTouch: boolean
  hasFinePointer: boolean
  hasCoarsePointer: boolean
  canHover: boolean
}

export interface DeviceProfile extends DeviceSignals {
  category: DeviceCategory
  orientation: DeviceOrientation
  isPhone: boolean
  isTablet: boolean
  isDesktop: boolean
  isLandscape: boolean
  /** True when the primary input is touch rather than a precise pointer. */
  isTouchPrimary: boolean
}

/**
 * A phone's shortest side stays well under this; a small tablet starts at it.
 * Using the shortest side keeps the result independent of orientation, so a
 * phone in landscape (844×390) is still a phone.
 */
export const PHONE_MAX_SHORT_SIDE = 600

/**
 * Classify a device from viewport and input capabilities.
 *
 * Rules, in order:
 * 1. Touch-first (touch, no fine pointer): phone below 600px shortest side,
 *    tablet otherwise. This covers phones in both orientations and hybrid
 *    coarse-pointer tablets.
 * 2. A fine pointer or hover capability: desktop. A touchscreen laptop stays a
 *    desktop; `hasTouch` is still true and can drive touch-sized controls.
 * 3. Neither capability is reported (old browser): fall back to width only.
 *
 * Width alone is never trusted while pointer information is available, so a
 * narrow desktop window is not mistaken for a phone.
 */
export function classifyDeviceProfile(signals: DeviceSignals): DeviceProfile {
  const { width, height, hasTouch, hasFinePointer, hasCoarsePointer, canHover } = signals
  const shortestSide = Math.min(width, height)
  const orientation: DeviceOrientation = width > height ? 'landscape' : 'portrait'
  const isTouchPrimary = hasTouch && !hasFinePointer

  let category: DeviceCategory
  if (hasTouch && !hasFinePointer) {
    category = shortestSide < PHONE_MAX_SHORT_SIDE ? 'phone' : 'tablet'
  } else if (hasFinePointer || canHover) {
    category = 'desktop'
  } else {
    category = width < 768 ? 'phone' : width < 1024 ? 'tablet' : 'desktop'
  }

  return {
    ...signals,
    category,
    orientation,
    isPhone: category === 'phone',
    isTablet: category === 'tablet',
    isDesktop: category === 'desktop',
    isLandscape: orientation === 'landscape',
    isTouchPrimary,
  }
}

const SERVER_SIGNALS: DeviceSignals = {
  width: 1024,
  height: 768,
  hasTouch: false,
  hasFinePointer: true,
  hasCoarsePointer: false,
  canHover: true,
}

const SERVER_PROFILE = classifyDeviceProfile(SERVER_SIGNALS)

const POINTER_QUERIES = ['(pointer: fine)', '(pointer: coarse)', '(hover: hover)'] as const

type Listener = () => void

const listeners = new Set<Listener>()
let cachedProfile: DeviceProfile | null = null
let detachListeners: (() => void) | null = null

function readSignals(): DeviceSignals {
  if (typeof window === 'undefined') return SERVER_SIGNALS

  const hasMatchMedia = typeof window.matchMedia === 'function'
  const matches = (query: string) => hasMatchMedia && window.matchMedia(query).matches
  const hasTouch =
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    'ontouchstart' in window

  return {
    width: window.innerWidth,
    height: window.innerHeight,
    hasTouch,
    hasFinePointer: matches('(pointer: fine)'),
    hasCoarsePointer: matches('(pointer: coarse)'),
    canHover: matches('(hover: hover)'),
  }
}

function profilesEqual(a: DeviceProfile, b: DeviceProfile): boolean {
  return (
    a.category === b.category &&
    a.orientation === b.orientation &&
    a.width === b.width &&
    a.height === b.height &&
    a.hasTouch === b.hasTouch &&
    a.hasFinePointer === b.hasFinePointer &&
    a.hasCoarsePointer === b.hasCoarsePointer &&
    a.canHover === b.canHover
  )
}

function readProfile(): DeviceProfile {
  const next = classifyDeviceProfile(readSignals())
  if (cachedProfile && profilesEqual(cachedProfile, next)) return cachedProfile
  cachedProfile = next
  return cachedProfile
}

function notifyIfChanged(): void {
  const previous = cachedProfile
  const next = readProfile()
  if (previous === next) return
  listeners.forEach((listener) => listener())
}

function attachListeners(): void {
  if (typeof window === 'undefined') return

  const queries = POINTER_QUERIES.map((query) => window.matchMedia(query))
  const update = () => notifyIfChanged()

  window.addEventListener('resize', update)
  window.addEventListener('orientationchange', update)
  queries.forEach((query) => query.addEventListener('change', update))

  detachListeners = () => {
    window.removeEventListener('resize', update)
    window.removeEventListener('orientationchange', update)
    queries.forEach((query) => query.removeEventListener('change', update))
  }
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  if (!detachListeners) attachListeners()

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && detachListeners) {
      detachListeners()
      detachListeners = null
    }
  }
}

function getSnapshot(): DeviceProfile {
  return readProfile()
}

function getServerSnapshot(): DeviceProfile {
  return SERVER_PROFILE
}

/**
 * The current device profile.
 *
 * Shared subscription: one set of resize/orientation/media-query listeners
 * serves every consumer, and listeners are removed when the last one unmounts.
 * `getServerSnapshot` returns a stable desktop-neutral profile so server
 * rendering and hydration never disagree; the real profile applies after
 * hydration. Ordinary responsive layout should still use CSS; use this hook
 * only when the component tree genuinely differs by device.
 */
export function useDeviceProfile(): DeviceProfile {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
