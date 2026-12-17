import { router, usePage } from '@inertiajs/react'
import { ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate } from '@/lib/format'

interface Movement {
  id: number
  date: string
  type: string
  quantity: number
  unit?: string | null
  reference?: string | null
  notes?: string | null
  user?: string | null
  running_balance?: number | null
  product?: { name?: string; sku?: string | null } | null
}

interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

interface Props {
  movements: Movement[]
  meta: Meta
}

const TYPE_LABEL: Record<string, string> = {
  purchase: 'Purchase',
  sale: 'Sale',
  adjustment: 'Adjustment',
  damage: 'Damage',
  consumption: 'Consumption',
  production: 'Production',
  'production-reversal': 'Production reversal',
  'sale-return': 'Sale return',
  'purchase-return': 'Purchase return',
  'transfer-in': 'Transfer in',
  'transfer-out': 'Transfer out',
  'transfer-cancel': 'Transfer cancel',
  return: 'Return',
}

export default function InventoryMovements() {
  const { movements, meta } = usePage().props as unknown as Props
  const goTo = (page: number) => router.get('/inventory/movements', { page }, { preserveState: true })

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Stock Movements</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Every inventory movement recorded by the company ledger.
          </p>
        </div>
        <div className="size-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
          <ArrowLeftRight className="size-5 text-primary" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            Movements <span className="text-muted-foreground font-normal">({meta.total})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {movements.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">No stock movements recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Date</th>
                    <th className="px-4 py-2 font-medium">Product</th>
                    <th className="px-4 py-2 font-medium">Type</th>
                    <th className="px-4 py-2 font-medium text-right">Quantity</th>
                    <th className="px-4 py-2 font-medium text-right">Balance</th>
                    <th className="px-4 py-2 font-medium">Reference</th>
                    <th className="px-4 py-2 font-medium">User</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-2 whitespace-nowrap">{formatDate(movement.date)}</td>
                      <td className="px-4 py-2">
                        <span className="font-medium">{movement.product?.name ?? '—'}</span>
                        {movement.product?.sku && (
                          <span className="ml-2 text-xs text-muted-foreground">{movement.product.sku}</span>
                        )}
                      </td>
                      <td className="px-4 py-2">{TYPE_LABEL[movement.type] ?? movement.type}</td>
                      <td
                        className={
                          movement.quantity < 0
                            ? 'px-4 py-2 text-right tabular-nums text-red-500'
                            : 'px-4 py-2 text-right tabular-nums text-emerald-600'
                        }
                      >
                        {movement.quantity > 0 ? '+' : ''}
                        {movement.quantity} {movement.unit ?? ''}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{movement.running_balance ?? '—'}</td>
                      <td className="px-4 py-2 text-xs text-muted-foreground">{movement.reference ?? '—'}</td>
                      <td className="px-4 py-2 text-xs text-muted-foreground">{movement.user ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {meta.last_page > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={meta.current_page <= 1}
            onClick={() => goTo(meta.current_page - 1)}
          >
            <ChevronLeft className="size-4" /> Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {meta.current_page} of {meta.last_page}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => goTo(meta.current_page + 1)}
          >
            Next <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
