import { Head, Link, usePage } from '@inertiajs/react'
import { ArrowLeft, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

export default function MyCommissionPage() {
  const { props } = usePage<any>()
  const calculations = props.calculations ?? []
  const paid = calculations.filter((c: any) => c.status === 'paid').reduce((sum: number, c: any) => sum + c.total_commission, 0)
  const pending = calculations.filter((c: any) => c.status !== 'paid' && c.status !== 'void').reduce((sum: number, c: any) => sum + c.total_commission, 0)

  return (
    <>
      <Head title="My Commission" />
      <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
        <Link href="/company/utilities" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Utilities
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
            <Wallet className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">My Commission</h1>
            <p className="text-sm text-muted-foreground">Your commission calculations and payouts.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card><CardContent className="p-3"><div className="text-xs text-muted-foreground">Pending</div><div className="text-lg font-semibold tabular-nums">{pending}</div></CardContent></Card>
          <Card><CardContent className="p-3"><div className="text-xs text-muted-foreground">Paid</div><div className="text-lg font-semibold tabular-nums">{paid}</div></CardContent></Card>
        </div>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Period</th>
                  <th className="px-4 py-2 font-medium">Commission</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {calculations.map((calc: any) => (
                  <tr key={calc.id}>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{calc.period_start} → {calc.period_end}</td>
                    <td className="px-4 py-3 tabular-nums font-medium">{calc.total_commission}</td>
                    <td className="px-4 py-3"><Badge variant="outline">{calc.status}</Badge></td>
                  </tr>
                ))}
                {calculations.length === 0 && (
                  <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">No commission records yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
