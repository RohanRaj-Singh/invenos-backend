/**
 * Whether a nested permission group grants an action.
 *
 * The server's map keeps legacy camelCase action names (`viewFinancial`)
 * while routes and navigation may use the canonical snake_case form
 * (`view_financial`). Both name the same permission, so either spelling
 * grants; an explicit false is never treated as granted.
 */
export function grantsAction(group: Record<string, boolean> | undefined, action: string): boolean {
  if (!group) return false
  if (group[action] === true) return true

  const snake = action.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
  const camel = action.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())

  return group[snake] === true || group[camel] === true
}
