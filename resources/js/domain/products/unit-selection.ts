import { convertQuantityOnUnitChange } from '@/domain/products/unit-quantity'
import { getStepForLine } from '@/domain/products/unit-stepping'
import { computeCustomUnitPrice, computePricePerBaseUnit } from '@/domain/products/pricing'
import { getCustomUnitOptions, getUnit } from '@/lib/units'

export interface UnitChoice {
  /** Stable id of the option: a selling-unit id, a base-unit id, or a custom id. */
  id: string
  label: string
  /** How many base units one of this option holds. */
  factor: number
  /** True for the measurement options that are not real selling units. */
  custom?: boolean
  /** The price of one of this option. */
  price: number
}

export interface UnitSelectionState {
  /** The option id currently in effect. */
  unitId: string
  /** The quantity expressed in the selected unit. */
  quantity: number
  /** How many base units one of the selected unit holds. */
  factor: number
  /** The price of one of the selected unit. */
  price: number
  /** The label of the selected unit. */
  label: string
}

interface PrimaryChoice {
  id: string
  label: string
  factor: number
  price: number
}

/**
 * The measurement options that belong to a base unit (grams, kilograms, …).
 *
 * These are the only units that can be converted freely: a selling unit is a
 * fixed pack, while a gram of a product is the same product in a smaller
 * amount.
 */
function measurementChoices(baseUnitId: string, pricePerBase: number): UnitChoice[] {
  return getCustomUnitOptions(baseUnitId).map((option) => ({
    id: option.id,
    label: option.label,
    factor: option.factor,
    custom: true,
    price: computeCustomUnitPrice(pricePerBase, option.factor),
  }))
}

/**
 * Build the unit options for a line, in display order.
 *
 * `primary` is the set of real units the transaction offers — a product's
 * selling units on a sale, the purchase pack on a purchase. The base unit and
 * the measurement options are added on top when they add something the
 * primary set does not already cover.
 *
 * Only units that can be expressed in the saved payload are offered. A sale
 * posts `selling_unit_id` or `custom_unit_id`, so a "per base unit" choice is
 * only meaningful when a selling unit already holds one base unit; the
 * measurement options cover the weight/volume/length case.
 */
export function buildUnitChoices({
  primary,
  baseUnitId,
  baseUnitName,
  includeBaseUnit = false,
  defaultUnit,
}: {
  primary: PrimaryChoice[]
  baseUnitId: string
  baseUnitName: string
  /** Offer the base unit itself as a choice (purchases can express it). */
  includeBaseUnit?: boolean
  /**
   * The selling unit the server prices measurement options from.
   *
   * The server derives a gram price from the product's default selling unit,
   * so the client must anchor on the same unit or the two will disagree and
   * the sale will be rejected as a price change.
   */
  defaultUnit?: { price: number; quantity: number }
}): UnitChoice[] {
  const choices: UnitChoice[] = primary.map((choice) => ({
    id: choice.id,
    label: choice.label,
    factor: choice.factor > 0 ? choice.factor : 1,
    price: choice.price,
  }))

  // The price of a single base unit, derived from the default selling unit.
  const anchor = defaultUnit ?? primary.find((c) => c.factor > 0)
  const anchorPrice = anchor ? anchor.price : 0
  const anchorFactor = anchor
    ? ('quantity' in anchor ? anchor.quantity : anchor.factor)
    : 0
  const pricePerBase =
    anchor && anchorFactor > 0 ? computePricePerBaseUnit(anchorPrice, anchorFactor) : 0

  // The base unit is only worth offering when nothing in the primary set
  // already is one base unit.
  const primaryHoldsOneBaseUnit = primary.some((c) => Math.abs(c.factor - 1) < 1e-9)

  if (includeBaseUnit && !primaryHoldsOneBaseUnit) {
    choices.push({
      id: baseUnitId,
      label: `Per ${baseUnitName}`,
      factor: 1,
      price: pricePerBase,
    })
  }

  for (const option of measurementChoices(baseUnitId, pricePerBase)) {
    // The same unit offered twice under different ids is a control the
    // operator cannot reason about.
    const duplicate = choices.some(
      (c) => c.label === option.label && Math.abs(c.factor - option.factor) < 1e-9,
    )
    if (!duplicate) choices.push(option)
  }

  return choices
}

/**
 * Switch a line to a different unit, keeping the amount of product constant.
 *
 * 2 packs of 10 kg must become 20 000 grams, not 2 grams. The conversion is
 * the same one the server applies, so the payload matches what is displayed.
 */
export function switchUnit(
  state: { quantity: number; factor: number; price: number },
  choice: UnitChoice,
): UnitSelectionState {
  const quantity = convertQuantityOnUnitChange(state.quantity, state.factor, choice.factor)
  const price = Number.isFinite(choice.price) ? choice.price : state.price

  return {
    unitId: choice.id,
    quantity,
    factor: choice.factor,
    price,
    label: choice.label,
  }
}

/**
 * The quantity step for a line, derived from what one unit actually holds.
 */
export function stepForChoice(choice: UnitChoice): number {
  return getStepForLine(choice.id, choice.factor)
}

/** The display name of a unit id, falling back to the id itself. */
export function baseUnitName(unitId: string): string {
  return getUnit(unitId)?.name ?? unitId
}
