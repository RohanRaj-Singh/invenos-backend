/**
 * The shape both POS and Purchase need after an inline create.
 *
 * `sellingUnits` is kept as the server sent it: the cart's normalizers already
 * understand the snake_case unit fields, and dropping the array here is what
 * made a newly created product impossible to add to a sale.
 */
export interface QuickProduct {
  id: string
  name: string
  sku: string
  baseUnitId: string
  salePrice: number
  purchaseCost: number
  sellingUnits: any[]
}

export function mapQuickProductResponse(product: any): QuickProduct {
  const sellingUnits = product?.selling_units ?? product?.sellingUnits ?? []
  const unit = sellingUnits.find((u: any) => u.is_default ?? u.isDefault) ?? sellingUnits[0]

  return {
    id: String(product.id),
    name: product.name,
    sku: product.sku ?? '',
    baseUnitId: product.base_unit_id || product.baseUnitId || 'piece',
    salePrice: Number(unit?.sale_price ?? unit?.salePrice ?? 0),
    purchaseCost: Number(product.default_purchase_cost ?? product.purchaseCost ?? 0),
    sellingUnits,
  }
}
