export const COMPANY_SCOPED_STORAGE_KEYS = [
  'invenos-pos-cart',
  'invenos-pos-discount',
  'invenos-pos-customer',
  'invenos-pos-held',
] as const

/**
 * Client state that is scoped to the active company. Keep this list in one
 * place so every company-switch entry point clears the same state.
 */
export function clearCompanyScopedClientState(): void {
  try {
    COMPANY_SCOPED_STORAGE_KEYS.forEach((key) => sessionStorage.removeItem(key))
  } catch {
    // Storage may be unavailable; switching itself is unaffected.
  }
}
