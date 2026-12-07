export function computePricePerBaseUnit(defaultPrice: number, baseUnitQuantity: number): number {
  if (baseUnitQuantity <= 0) return 0
  return defaultPrice / baseUnitQuantity
}

/**
 * The price of one custom measurement unit.
 *
 * The result is rounded to six decimals, not four: the unit price is
 * multiplied by the quantity to get the line total, so precision lost here is
 * multiplied too. At four decimals a gram of an Rs 799.83/kg product became
 * 0.7998, and 1 000 g then cost Rs 799.80 instead of Rs 799.83 — the same
 * product priced differently depending on the unit it was sold in.
 *
 * Money is still rounded to two decimals, but only at the line total, where it
 * is a financial boundary rather than an input to one.
 */
export function computeCustomUnitPrice(pricePerBase: number, factor: number): number {
  const raw = pricePerBase * factor
  return Math.round(raw * 1e6) / 1e6
}
