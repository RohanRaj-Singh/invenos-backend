import { useState } from 'react'
import { Head, router } from '@inertiajs/react'
import { AlertTriangle, ChevronRight, Plus, Scissors, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePermission } from '@/features/auth/PermissionGuard'
import { Pagination } from '@/features/stitching/Pagination'
import { PaymentStatusBadge, ProductionStatusBadge } from '@/features/stitching/StatusBadge'
import { todayLocal } from '@/features/stitching/measurements'
import type { OrderSummary, PaginationMeta, StatusOption, TailorOption } from '@/features/stitching/types'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

interface OrderFilters {
  search: string
  status: string
  payment_status: string
  date_from: string
  date_to: string
  delivery_from: string
  delivery_to: string
  tailor_id: number | ''
  overdue: boolean
  sort: string
  direction: string
  per_page: number
}

interface OrdersIndexProps {
  orders: OrderSummary[]
  meta: PaginationMeta
  filters: OrderFilters
  statuses: StatusOption[]
  paymentStatuses: StatusOption[]
  tailors: TailorOption[]
}

const selectClass =
  'h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring'

export default function StitchingOrdersPage({ orders, meta, filters, statuses, paymentStatuses, tailors }: OrdersIndexProps) {
  const canCreate = usePermission('stitching', 'create')
  const [search, setSearch] = useState(filters?.search ?? '')
  const today = todayLocal()

  const apply = (patch: Record<string, unknown> = {}) => {
    router.get(
      '/stitching/orders',
      {
        search,
        status: filters?.status ?? '',
        payment_status: filters?.payment_status ?? '',
        date_from: filters?.date_from ?? '',
        date_to: filters?.date_to ?? '',
        delivery_from: filters?.delivery_from ?? '',
        delivery_to: filters?.delivery_to ?? '',
        tailor_id: filters?.tailor_id ?? '',
        overdue: filters?.overdue ? 1 : '',
        sort: filters?.sort ?? 'order_date',
        direction: filters?.direction ?? 'desc',
        per_page: filters?.per_page ?? 20,
        ...patch,
      },
      { preserveState: true, preserveScroll: true, replace: true },
    )
  }

  const clear = () => {
    setSearch('')
    router.get('/stitching/orders', {}, { preserveState: true, preserveScroll: true, replace: true })
  }

  const isOverdue = (order: OrderSummary) =>
    Boolean(order.expected_delivery_date) &&
    !['delivered', 'cancelled'].includes(order.production_status) &&
    String(order.expected_delivery_date).slice(0, 10) < today

  const hasFilters =
    Boolean(
      filters?.search ||
        filters?.status ||
        filters?.payment_status ||
        filters?.date_from ||
        filters?.date_to ||
        filters?.delivery_from ||
        filters?.delivery_to ||
        filters?.tailor_id ||
        filters?.overdue,
    )

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Head title="Stitching Orders" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <Scissors className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Stitching</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Stitching Orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {meta?.total ?? 0} order{(meta?.total ?? 0) === 1 ? '' : 's'} for this company
          </p>
        </div>
        {canCreate && (
          <Button size="sm" className="h-9 gap-1.5 shadow-sm" onClick={() => router.visit('/stitching/orders/create')}>
            <Plus className="size-4" />
            New Order
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') apply({ search })
            }}
            placeholder="Order number, customer or phone…"
            className="h-10 pl-9"
          />
          {search && (
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              onClick={() => {
                setSearch('')
                apply({ search: '' })
              }}
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <select value={filters?.status ?? ''} onChange={(event) => apply({ status: event.target.value })} className={selectClass}>
          <option value="">All production statuses</option>
          {statuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <select
          value={filters?.payment_status ?? ''}
          onChange={(event) => apply({ payment_status: event.target.value })}
          className={selectClass}
        >
          <option value="">All payment statuses</option>
          {paymentStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <Input
          type="date"
          value={filters?.date_from ?? ''}
          onChange={(event) => apply({ date_from: event.target.value })}
          className="h-10 w-36"
          aria-label="From date"
        />
        <Input
          type="date"
          value={filters?.date_to ?? ''}
          onChange={(event) => apply({ date_to: event.target.value })}
          className="h-10 w-36"
          aria-label="To date"
        />

        <Input
          type="date"
          value={filters?.delivery_from ?? ''}
          onChange={(event) => apply({ delivery_from: event.target.value })}
          className="h-10 w-36"
          aria-label="Delivery from"
          title="Delivery from"
        />
        <Input
          type="date"
          value={filters?.delivery_to ?? ''}
          onChange={(event) => apply({ delivery_to: event.target.value })}
          className="h-10 w-36"
          aria-label="Delivery to"
          title="Delivery to"
        />

        <select
          value={filters?.tailor_id ?? ''}
          onChange={(event) => apply({ tailor_id: event.target.value })}
          className={selectClass}
          aria-label="Tailor"
        >
          <option value="">All tailors</option>
          {tailors.map((tailor) => (
            <option key={tailor.id} value={tailor.id}>
              {tailor.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => apply({ overdue: filters?.overdue ? '' : 1 })}
          className={cn(
            'inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
            filters?.overdue
              ? 'border-destructive bg-destructive/10 text-destructive'
              : 'border-border text-muted-foreground hover:text-foreground',
          )}
        >
          <AlertTriangle className="size-3.5" />
          Overdue
        </button>

        <select
          value={`${filters?.sort ?? 'order_date'}:${filters?.direction ?? 'desc'}`}
          onChange={(event) => {
            const [sort, direction] = event.target.value.split(':')
            apply({ sort, direction })
          }}
          className={selectClass}
          aria-label="Sort"
        >
          <option value="order_date:desc">Newest first</option>
          <option value="order_date:asc">Oldest first</option>
          <option value="expected_delivery_date:asc">Delivery date</option>
          <option value="total_amount:desc">Highest amount</option>
          <option value="order_number:desc">Order number</option>
        </select>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clear} className="gap-1 text-muted-foreground">
            <X className="size-3.5" /> Clear
          </Button>
        )}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-border md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Garments</th>
              <th className="px-4 py-3">Delivery</th>
              <th className="px-4 py-3">Production</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Outstanding</th>
              <th className="px-2 py-3" />
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16 text-center text-sm text-muted-foreground">
                  <Scissors className="mx-auto mb-2 size-8 text-muted-foreground/30" />
                  No stitching orders match these filters.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => router.visit(`/stitching/orders/${order.id}`)}
                  className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-muted/30"
                >
                  <td className="px-4 py-3.5">
                    <div className="font-mono text-sm font-medium text-foreground">{order.order_number}</div>
                    <div className="text-[11px] text-muted-foreground">{formatDate(order.order_date)}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-sm font-medium text-foreground">{order.customer_name}</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground">{order.items_count ?? '—'}</td>
                  <td className="px-4 py-3.5">
                    <span className={cn('text-sm', isOverdue(order) ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                      {formatDate(order.expected_delivery_date)}
                    </span>
                    {isOverdue(order) && <div className="text-[10px] font-medium uppercase text-destructive">Overdue</div>}
                  </td>
                  <td className="px-4 py-3.5">
                    <ProductionStatusBadge status={order.production_status} label={order.production_status_label} />
                  </td>
                  <td className="px-4 py-3.5">
                    <PaymentStatusBadge status={order.payment_status} />
                  </td>
                  <td className="px-4 py-3.5 text-right text-sm font-medium">{formatCurrency(Number(order.total_amount))}</td>
                  <td className="px-4 py-3.5 text-right text-sm">
                    <span className={Number(order.outstanding_balance) > 0 ? 'font-medium text-amber-600' : 'text-muted-foreground'}>
                      {formatCurrency(Number(order.outstanding_balance))}
                    </span>
                  </td>
                  <td className="px-2 py-3.5">
                    <ChevronRight className="size-4 text-muted-foreground/40" />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {orders.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            <Scissors className="mx-auto mb-2 size-10 text-muted-foreground/30" />
            No stitching orders match these filters.
          </div>
        ) : (
          orders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => router.visit(`/stitching/orders/${order.id}`)}
              className="w-full rounded-xl border border-border bg-background p-4 text-left transition-colors hover:bg-muted/30"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-sm font-semibold">{order.order_number}</div>
                  <div className="text-sm text-foreground">{order.customer_name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {formatDate(order.order_date)} · Delivery {formatDate(order.expected_delivery_date)}
                  </div>
                </div>
                <ChevronRight className="mt-1 size-4 text-muted-foreground/40" />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <ProductionStatusBadge status={order.production_status} label={order.production_status_label} />
                <PaymentStatusBadge status={order.payment_status} />
                {isOverdue(order) && (
                  <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-destructive">
                    Overdue
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total {formatCurrency(Number(order.total_amount))}</span>
                <span className={Number(order.outstanding_balance) > 0 ? 'font-medium text-amber-600' : 'text-muted-foreground'}>
                  Due {formatCurrency(Number(order.outstanding_balance))}
                </span>
              </div>
            </button>
          ))
        )}
      </div>

      <Pagination meta={meta} url="/stitching/orders" query={{ ...filters, search }} label="orders" />
    </div>
  )
}
