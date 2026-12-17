import { usePage } from '@inertiajs/react'
import { Coins } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'

interface CategoryValue {
  category: string
  products: number
  value: number
}

interface Props {
  valuation: {
    total_value: number
    by_category: CategoryValue[]
  }
}

export default function InventoryValuation() {
  const { valuation } = usePage().props as unknown as Props
  const categories = valuation?.by_category ?? []

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Inventory Valuation</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Current stock valued at selling price, grouped by category.
          </p>
        </div>
        <div className="size-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
          <Coins className="size-5 text-primary" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Total Value</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold tabular-nums">{formatCurrency(valuation?.total_value ?? 0)}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">By Category</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {categories.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">No stock to value yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Category</th>
                  <th className="px-4 py-2 font-medium text-right">Products</th>
                  <th className="px-4 py-2 font-medium text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((row) => (
                  <tr key={row.category} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-2">{row.category}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{row.products}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(row.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
