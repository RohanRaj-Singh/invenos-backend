/**
 * Pages rendered without the application shell.
 *
 * The shell's overflow clips everything below the first viewport when the
 * browser paginates a print document, so print surfaces must render bare.
 * Shared with PrintWorkspace: on a bare page its mobile action bar sits on the
 * bottom edge, while inside the shell it must stack above BottomNav.
 */
export const PRINT_PAGES = new Set([
  'sales/SalePrint',
  'sales/ReceiptPrint',
  'sales/BulkPrint',
  'purchases/PurchasePrint',
  'purchases/BulkPrint',
  'payments/PaymentPrint',
  'reports/StockPrint',
  'returns/ReturnPrint',
])

export function isPrintPage(component: string): boolean {
  return PRINT_PAGES.has(component)
}
