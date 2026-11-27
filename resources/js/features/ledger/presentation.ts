export interface LedgerViewRow {
  id: string
  date: string
  reference: string
  description: string
  debit: number
  credit: number
  runningBalance: number
  type: string
  method?: string
  contactId: string
}

export const LEDGER_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  invoice: { label: 'Invoice', color: 'text-blue-600' },
  collection: { label: 'Collection', color: 'text-emerald-600' },
  advance: { label: 'Advance', color: 'text-purple-600' },
  refund: { label: 'Refund', color: 'text-red-600' },
  adjustment: { label: 'Adjustment', color: 'text-amber-600' },
  payout: { label: 'Payout', color: 'text-orange-600' },
}
