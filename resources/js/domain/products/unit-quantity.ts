/**
 * Quantity handling when an operator switches a line to a different unit.
 *
 * The quantity typed is in whatever unit was selected at the time, so the same
 * number must not silently carry over to a unit of a different size: 2 packs of
 * 10kg becoming 2 grams drops stock by 99.99% with no warning.
 */

/**
 * Keep the amount of product constant while changing units.
 *
 * @param quantity   The number currently displayed.
 * @param fromFactor How many base units one old unit held.
 * @param toFactor   How many base units one new unit holds.
 */
export function convertQuantityOnUnitChange(
  quantity: number,
  fromFactor: number,
  toFactor: number,
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return quantity
  if (!Number.isFinite(fromFactor) || !Number.isFinite(toFactor)) return quantity
  if (fromFactor <= 0 || toFactor <= 0) return quantity

  const converted = (quantity * fromFactor) / toFactor
  if (!Number.isFinite(converted) || converted <= 0) return quantity

  return roundQuantity(converted)
}

/** Trim float noise (0.30000000000000004) without losing real precision. */
export function roundQuantity(value: number): number {
  return Math.round((value + Number.EPSILON) * 1e6) / 1e6
}

/**
 * A unit larger than a single base unit (a pack, a box) is a whole thing: you
 * cannot buy 0.5 of a "Pack of 10". Millilitres and grams are divisible.
 */
export function isWholeUnit(factor: number): boolean {
  return Number.isFinite(factor) && factor >= 1 && Number.isInteger(factor)
}
