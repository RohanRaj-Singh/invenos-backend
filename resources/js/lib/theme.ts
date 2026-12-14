/**
 * One theme decision for every layout.
 *
 * Dark mode used to be applied only by AppLayout, so workspace and print pages
 * either stayed light or inherited a leaked `dark` class from the previous
 * page. Reading and applying it at application boot makes every layout agree.
 */

const STORAGE_KEY = 'invenos-theme'

function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function storedDarkMode(): boolean | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    if (value === 'dark') return true
    if (value === 'light') return false
  } catch {
    // Storage can be unavailable (private mode, disabled cookies).
  }
  return null
}

/** Stored choice first, then the operating-system preference. */
export function initialDarkMode(): boolean {
  return storedDarkMode() ?? systemPrefersDark()
}

/** Apply the theme class; only an explicit user choice is persisted. */
export function setDarkMode(dark: boolean, persist = false): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', dark)
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light')
    } catch {
      // Non-fatal: the current page still uses the chosen theme.
    }
  }
}

/** Boot helper: make the first paint agree with the stored/system theme. */
export function initializeTheme(): boolean {
  const dark = initialDarkMode()
  setDarkMode(dark)
  return dark
}
