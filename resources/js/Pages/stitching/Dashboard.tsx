import { Head, router } from '@inertiajs/react'
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Hammer,
  PackageCheck,
  Plus,
  RotateCcw,
  Ruler,
  Scissors,
  UserRound,
  Wallet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { usePermission } from '@/features/auth/PermissionGuard'
import { PaymentStatusBadge, ProductionStatusBadge } from '@/features/stitching/StatusBadge'
import type { OrderSummary } from '@/features/stitching/types'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface DashboardProps {
  stats: Record<string, number | string>
  recentOrders: OrderSummary[]
  overdueOrders: OrderSummary[]
}

const cards: { key: string; label: string; icon: typeof Scissors; tone: string }[] = [
  { key: 'received_today', label: 'Received today', icon: ClipboardList, tone: 'text-blue-600 bg-blue-50 dark:bg-blue-500/10' },
  { key: 'in_progress', label: 'In progress', icon: Hammer, tone: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10' },
  { key: 'awaiting_tailor', label: 'Awaiting tailor', icon: UserRound, tone: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10' },
  { key: 'ready_for_fitting', label: 'Ready for fitting', icon: Ruler, tone: 'text-violet-600 bg-violet-50 dark:bg-violet-500/10' },
  { key: 'ready_for_delivery', label: 'Ready for delivery', icon: PackageCheck, tone: 'text-teal-600 bg-teal-50 dark:bg-teal-500/10' },
  { key: 'overdue', label: 'Overdue', icon: AlertTriangle, tone: 'text-red-600 bg-red-50 dark:bg-red-500/10' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10' },
]

export default function StitchingDashboardPage({ stats, recentOrders, overdueOrders }: DashboardProps) {
  const canCreate = usePermission('stitching', 'create')
  const canViewReports = usePermission('stitching', 'viewReports')
  const canViewOrders = usePermission('stitching', 'view')

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Head title="Stitching" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <Scissors className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Stitching</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Stitching Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Today&apos;s workshop at a glance.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canViewReports && (
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => router.visit('/stitching/reports')}>
              <BarChart3 className="size-4" />
              Reports
            </Button>
          )}
          {canCreate && (
            <Button size="sm" className="h-9 gap-1.5 shadow-sm" onClick={() => router.visit('/stitching/orders/create')}>
              <Plus className="size-4" />
              New Order
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.key} size="sm">
              <CardContent className="flex items-center gap-3 p-4">
                <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', card.tone)}>
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xl font-semibold leading-tight">{stats?.[card.key] ?? 0}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{card.label}</div>
                </div>
              </CardContent>
            </Card>
          )
        })}
        <Card size="sm" className="border-dashed">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Scissors className="size-5" />
            </div>
            <div>
              <div className="text-xl font-semibold leading-tight">{stats?.active ?? 0}</div>
              <div className="text-[11px] text-muted-foreground">Active orders</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MoneyCard icon={Wallet} label="Outstanding receivables" value={Number(stats?.outstanding ?? 0)} tone="text-amber-600 bg-amber-50 dark:bg-amber-500/10" />
        <MoneyCard icon={RotateCcw} label="Refund due" value={Number(stats?.refund_due ?? 0)} tone="text-red-600 bg-red-50 dark:bg-red-500/10" />
        <MoneyCard icon={Banknote} label="Collected today" value={Number(stats?.collected_today ?? 0)} tone="text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10" />
      </div>

      {canViewOrders && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => router.visit('/stitching/orders?overdue=1')}>
            Overdue orders
          </Button>
          <Button variant="outline" size="sm" onClick={() => router.visit('/stitching/orders?payment_status=partial')}>
            Partially paid
          </Button>
          <Button variant="outline" size="sm" onClick={() => router.visit('/stitching/orders?status=ready')}>
            Ready for delivery
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold">Recent orders</h2>
                <Button variant="ghost" size="sm" onClick={() => router.visit('/stitching/orders')}>
                  View all
                </Button>
              </div>
              {recentOrders.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  <Scissors className="mx-auto mb-2 size-8 text-muted-foreground/30" />
                  No stitching orders yet.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {recentOrders.map((order) => (
                    <li key={order.id}>
                      <button
                        type="button"
                        onClick={() => router.visit(`/stitching/orders/${order.id}`)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-medium">{order.order_number}</span>
                            <ProductionStatusBadge status={order.production_status} label={order.production_status_label} />
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {order.customer_name} Â· Delivery {formatDate(order.expected_delivery_date)}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-sm font-medium">{formatCurrency(Number(order.total_amount))}</div>
                          <PaymentStatusBadge status={order.payment_status} />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
                <AlertTriangle className="size-4" />
                Overdue
              </h2>
              <span className="text-xs text-muted-foreground">{stats?.overdue ?? 0}</span>
            </div>
            {overdueOrders.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-muted-foreground">Nothing overdue. Good.</div>
            ) : (
              <ul className="divide-y divide-border">
                {overdueOrders.map((order) => (
                  <li key={order.id}>
                    <button
                      type="button"
                      onClick={() => router.visit(`/stitching/orders/${order.id}`)}
                      className="w-full px-4 py-3 text-left transition-colors hover:bg-muted/30"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-medium">{order.order_number}</span>
                        <span className="text-xs font-medium text-destructive">
                          {formatDate(order.expected_delivery_date)}
                        </span>
                      </div>
                      <div className="truncate text-xs text-muted-foreground">{order.customer_name}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
function MoneyCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Wallet
  label: string
  value: number
  tone: string
}) {
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3 p-4">
        <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tone)}>
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-lg font-semibold leading-tight">{formatCurrency(value)}</div>
          <div className="truncate text-[11px] text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
  )
}