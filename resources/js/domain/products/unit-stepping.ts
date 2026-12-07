/**
 * Units that are smaller than the base unit of their measurement type.
 *
 * Stepping one of these by one is tedious — nobody weighs out 1 g at a time on
 * a 20 kg sale — so they move in tens.
 */
const SMALL_UNIT_IDS = new Set(['__custom_gram', '__custom_ml', '__custom_cm'])

/**
 * Custom units that are the same size as the base unit.
 *
 * `__custom_kg` on a product stocked in kilograms is a kilogram, not a
 * fine-grained amount of one. The old rule stepped every `__custom_` id by
 * 0.1, which made a kilogram line creep up in tenths and accumulate float
 * drift (1.1 → 1.2000000000000002 → 1.3000000000000003) into the quantity that
 * is posted to the server.
 */
const BASE_SIZED_CUSTOM_IDS = new Set(['__custom_kg', '__custom_liter', '__custom_meter'])

/**
 * Quantity increment for a selling unit.
 *
 * Null-safe: callers pass a unit id that may be absent (a simple product with
 * no explicit selling unit), and a bare `.startsWith` on undefined crashed the
 * whole POS tree rather than degrading to the base step.
 */
export function getIncrementForUnit(unitId?: string | null): number {
  if (!unitId) return 1
  if (SMALL_UNIT_IDS.has(unitId)) return 10
  if (BASE_SIZED_CUSTOM_IDS.has(unitId)) return 1
  if (unitId.startsWith('__custom_')) return 0.1
  return 1
}

export function getStepForUnit(unitId?: string | null): string {
  return getIncrementForUnit(unitId) < 1 ? '0.1' : '1'
}

/**
 * Step for a line, derived from what one unit actually holds.
 *
 * The unit id alone could not answer this for a real selling unit: its id is a
 * number, so everything stepped by 1 — including a 250 g pack, where +1 meant
 * +250 g. The factor is the only reliable input.
 *
 * - a unit worth a whole number of base units is a whole thing (0.5 of a
 *   "Pack of 10" is not a thing a shop sells), so step 1
 * - units smaller than the base (a gram of a kilogram product) step in 10s
 * - anything else fractional steps by 0.1
 *
 * The id is consulted first only for the genuinely small units: a base-sized
 * custom id such as `__custom_kg` must fall through to its factor, or a
 * kilogram would step in tenths.
 */
export function getStepForLine(fromId?: string | null, factor?: number | null): number {
  if (fromId && SMALL_UNIT_IDS.has(fromId)) return 10

  if (typeof factor === 'number' && Number.isFinite(factor) && factor > 0) {
    if (Number.isInteger(factor) && factor >= 1) return 1
    return factor < 1 ? 10 : 0.1
  }

  return getIncrementForUnit(fromId)
}
