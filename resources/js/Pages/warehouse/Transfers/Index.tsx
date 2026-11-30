import { Head, Link, usePage } from '@inertiajs/react'
import { ArrowRight, Plus, Send } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/AuthContext'

const statusLabel: Record<string, string> = {
  sent: 'Waiting for confirmation',
  confirmed: 'Confirmed',
  cancelled: 'Reversed',
}

const warehouseFilters = [
  { value: '', label: 'All' },
  { value: 'sent', label: 'Waiting for confirmation' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Reversed' },
]

export default function TransfersIndexPage() {
  const { props } = usePage<any>()
  const { can } = useAuth()
  const company = props.company
  const rows = props.transfers?.data ?? []
  const activeFilter = props.filters?.status ?? ''
  const isWarehouse = company?.business_type === 'warehouse'
  const canCreate = isWarehouse && can('warehouse', 'transfers.create')

  return (
    <>
      <Head title={isWarehouse ? 'Transfers' : 'Received Stock'} />
      <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              {isWarehouse ? 'Transfers' : 'Received Stock'}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {isWarehouse
                ? 'Send stock to retail companies. Inventory moves immediately.'
                : 'Stock sent to you by a warehouse.'}
            </p>
          </div>

          {canCreate && (
            <Link href="/transfers/create" className={buttonVariants({ size: 'default' }) + ' gap-2'}>
              <Plus className="size-4" /> Send stock
            </Link>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {warehouseFilters.map((filter) => {
            const href = filter.value ? `/transfers?status=${filter.value}` : '/transfers'
            const active = activeFilter === filter.value

            return (
              <Link
                key={filter.value || 'all'}
                href={href}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                {filter.label}
              </Link>
            )
          })}
        </div>

        {rows.length === 0 ? (
          <Card>
            <CardContent className="px-6 py-10 text-center">
              <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-muted">
                <Send className="size-4 text-muted-foreground" />
              </div>
              <h2 className="mt-3 text-sm font-semibold">
                {isWarehouse ? 'No transfers here' : 'No stock received yet'}
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                {activeFilter
                  ? 'Try another filter.'
                  : isWarehouse
                    ? 'Send stock to a retail company when you are ready.'
                    : 'Stock sent to this company will appear here.'}
              </p>
              {isWarehouse && !activeFilter && canCreate && (
                <Link href="/transfers/create" className={buttonVariants({ size: 'default' }) + ' mt-4 gap-2'}>
                  <Plus className="size-4" /> Send stock
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {rows.map((transfer: any) => {
              const counterpart = isWarehouse ? transfer.destination : transfer.source
              const date = transfer.dispatched_at ?? transfer.created_at

              return (
                <Link key={transfer.id} href={`/transfers/${transfer.id}`} className="block">
                  <Card size="sm" className="transition-colors hover:border-ring">
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold">{transfer.transfer_number}</span>
                          <StatusBadge status={transfer.status} />
                        </div>
                        <p className="mt-1 truncate text-sm">
                          {isWarehouse ? 'To ' : 'From '}
                          <span className="font-medium">{counterpart?.name}</span>
                          <span className="text-muted-foreground"> · {counterpart?.code}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {transfer.product_count} {transfer.product_count === 1 ? 'product' : 'products'}
                          {Array.isArray(transfer.stock_unit_summary) && transfer.stock_unit_summary.length > 0 && (
                            <> · {transfer.stock_unit_summary.join(' · ')}</>
                          )}
                          {' · '}
                          {new Date(date).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-right">
                        <span className="text-sm font-medium tabular-nums">
                          {Number(transfer.total_transfer_value ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                        <ArrowRight className="size-4 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}

        {props.transfers?.last_page > 1 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Page {props.transfers.current_page} of {props.transfers.last_page}
            </span>
            <div className="flex gap-2">
              {props.transfers.current_page > 1 && (
                <Link
                  href={`/transfers?page=${props.transfers.current_page - 1}${activeFilter ? `&status=${activeFilter}` : ''}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Previous
                </Link>
              )}
              {props.transfers.current_page < props.transfers.last_page && (
                <Link
                  href={`/transfers?page=${props.transfers.current_page + 1}${activeFilter ? `&status=${activeFilter}` : ''}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'confirmed'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : status === 'cancelled'
        ? 'border-red-200 bg-red-50 text-red-700'
        : 'border-blue-200 bg-blue-50 text-blue-700'

  return (
    <Badge variant="outline" className={cn('text-[10px]', tone)}>
      {statusLabel[status] ?? status}
    </Badge>
  )
}
