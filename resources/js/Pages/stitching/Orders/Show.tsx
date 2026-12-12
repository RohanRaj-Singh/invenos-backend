import { useState } from 'react'
import { Head, router } from '@inertiajs/react'
import {
  ArrowLeft,
  CalendarClock,
  CircleDollarSign,
  Clock,
  Pencil,
  Printer,
  Scissors,
  ShieldAlert,
  UserRound,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { usePermission } from '@/features/auth/PermissionGuard'
import {
  CancelOrderDialog,
  DeliveryDateDialog,
  OverrideStatusDialog,
  RecordPaymentDialog,
  ReversePaymentDialog,
  StatusDialog,
  TailorDialog,
} from '@/features/stitching/OrderActionDialogs'
import { PaymentStatusBadge, ProductionStatusBadge, humanize } from '@/features/stitching/StatusBadge'
import { todayLocal } from '@/features/stitching/measurements'
import type {
  OrderDetail,
  OrderEvent,
  PaymentRow,
  PreviousOrder,
  ProfileSummary,
  StatusOption,
  TailorOption,
} from '@/features/stitching/types'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface OrderShowProps {
  order: OrderDetail
  events: OrderEvent[]
  payments: PaymentRow[]
  previousOrders: PreviousOrder[]
  profiles: ProfileSummary[]
  nextStatuses: StatusOption[]
  statuses: StatusOption[]
  paymentMethods: string[]
  refundDue: string
  tailors: TailorOption[]
}

const eventLabels: Record<string, string> = {
  created: 'Order created',
  status_changed: 'Status changed',
  delivery_date_changed: 'Delivery date changed',
  tailor_assigned: 'Tailor assigned',
  measurements_updated: 'Measurements updated',
  charges_updated: 'Charges updated',
  payment_recorded: 'Payment recorded',
  payment_reversed: 'Payment reversed',
  cancelled: 'Order cancelled',
  note_added: 'Note',
}

const eventTones: Record<string, string> = {
  payment_recorded: 'bg-emerald-500',
  payment_reversed: 'bg-amber-500',
  cancelled: 'bg-red-500',
  tailor_assigned: 'bg-indigo-500',
  delivery_date_changed: 'bg-sky-500',
}

export default function StitchingOrderDetailPage({
  order,
  events,
  payments,
  previousOrders,
  profiles,
  nextStatuses,
  statuses,
  paymentMethods,
  refundDue,
  tailors,
}: OrderShowProps) {
  const canEdit = usePermission('stitching', 'edit')
  const canUpdateStatus = usePermission('stitching', 'updateStatus')
  const canOverrideStatus = usePermission('stitching', 'overrideStatus')
  const canAssignTailor = usePermission('stitching', 'assignTailor')
  const canOverrideDelivery = usePermission('stitching', 'overrideDelivery')
  const canRecordPayment = usePermission('stitching', 'recordPayment')
  const canReversePayment = usePermission('stitching', 'reversePayment')
  const canCancel = usePermission('stitching', 'cancel')
  const canPrint = usePermission('stitching', 'print')

  const [statusTarget, setStatusTarget] = useState<StatusOption | null>(null)
  const [overrideOpen, setOverrideOpen] = useState(false)
  const [tailorOpen, setTailorOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [deliveryOpen, setDeliveryOpen] = useState(false)
  const [reverseTarget, setReverseTarget] = useState<PaymentRow | null>(null)

  const terminal = order.production_status === 'delivered' || order.production_status === 'cancelled'
  const cancelled = order.production_status === 'cancelled'
  const overdue =
    Boolean(order.expected_delivery_date) &&
    !terminal &&
    String(order.expected_delivery_date).slice(0, 10) < todayLocal()

  const tailorHistory = events.filter((event) => event.type === 'tailor_assigned')
  const canSettle = Number(order.outstanding_balance) > 0 && !cancelled
  const refundDueNumber = Number(refundDue)
  const isActivePayment = (payment: PaymentRow) =>
    payment.reversed_at === null && payment.reversal_of_id === null && ['collection', 'refund'].includes(payment.type)

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Head title={`Stitching Order ${order.order_number}`} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => router.visit('/stitching/orders')}
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to orders
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-xl font-semibold tracking-tight sm:text-2xl">{order.order_number}</h1>
            <ProductionStatusBadge status={order.production_status} label={order.production_status_label} />
            <PaymentStatusBadge status={order.payment_status} />
            {overdue && (
              <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-destructive">
                Overdue
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Taken {formatDateTime(order.created_at)} · {humanize(order.priority)} priority
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canPrint && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => router.visit(`/stitching/orders/${order.id}/print`)}
            >
              <Printer className="size-3.5" />
              Print receipt
            </Button>
          )}
          {canEdit && !terminal && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => router.visit(`/stitching/orders/${order.id}/edit`)}>
              <Pencil className="size-3.5" />
              Edit order
            </Button>
          )}
          {canCancel && !terminal && (
            <Button size="sm" variant="destructive" className="gap-1.5" onClick={() => setCancelOpen(true)}>
              <ShieldAlert className="size-3.5" />
              Cancel order
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Scissors className="size-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Current production status
                </div>
                <div className="text-lg font-semibold">{humanize(order.production_status)}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canUpdateStatus &&
                nextStatuses.map((status) => (
                  <Button key={status.value} size="sm" onClick={() => setStatusTarget(status)}>
                    Mark {status.label}
                  </Button>
                ))}
              {canOverrideStatus && !terminal && (
                <Button size="sm" variant="outline" onClick={() => setOverrideOpen(true)}>
                  Override status
                </Button>
              )}
              {!terminal && nextStatuses.length === 0 && !canOverrideStatus && (
                <span className="text-xs text-muted-foreground">No further workflow actions.</span>
              )}
            </div>
          </div>
          <StatusStepper statuses={statuses} current={order.production_status} />
        </CardContent>
      </Card>

      {cancelled && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <p className="font-medium">This order was cancelled{order.cancellation_reason ? `: ${order.cancellation_reason}` : '.'}</p>
          {refundDueNumber > 0 && (
            <p className="mt-1 text-xs">
              Refund due to the customer: <strong>{formatCurrency(refundDueNumber)}</strong>. The payments stay in the ledger
              until each one is refunded from the payment history below.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <Scissors className="size-4 text-primary" />
              <CardTitle>Garments &amp; measurements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {order.items.length === 0 && <p className="text-sm text-muted-foreground">No garments on this order.</p>}
              {order.items.map((item, index) => (
                <div key={item.id} className="rounded-xl border border-border">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                        {index + 1}
                      </span>
                      <span className="text-sm font-semibold text-foreground">{item.garment_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.quantity} × {formatCurrency(Number(item.unit_price))}
                      </span>
                    </div>
                    <span className="text-sm font-semibold">{formatCurrency(Number(item.line_total))}</span>
                  </div>
                  <div className="space-y-3 p-4">
                    {item.measurements.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No measurements were recorded.</p>
                    ) : (
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
                        {item.measurements.map((row) => (
                          <div key={`${row.field_id}-${row.code}`} className="flex items-baseline justify-between gap-2 border-b border-dashed border-border/60 pb-1">
                            <dt className="truncate text-xs text-muted-foreground">{row.label}</dt>
                            <dd className="font-medium">
                              {row.value} <span className="text-[10px] uppercase text-muted-foreground">{row.unit}</span>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {(item.fabric_description || item.design_notes || item.item_notes) && (
                      <div className="grid gap-2 text-xs sm:grid-cols-3">
                        {item.fabric_description && (
                          <div>
                            <div className="font-medium text-muted-foreground">Fabric</div>
                            <div>{item.fabric_description}</div>
                          </div>
                        )}
                        {item.design_notes && (
                          <div>
                            <div className="font-medium text-muted-foreground">Design</div>
                            <div>{item.design_notes}</div>
                          </div>
                        )}
                        {item.item_notes && (
                          <div>
                            <div className="font-medium text-muted-foreground">Notes</div>
                            <div>{item.item_notes}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {order.customer_instructions && (
                <div className="rounded-lg bg-muted/40 p-3 text-sm">
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Customer instructions
                  </div>
                  {order.customer_instructions}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <CircleDollarSign className="size-4 text-primary" />
              <CardTitle>Payment history</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {payments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payments recorded.</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {payments.map((payment) => (
                    <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-medium">{formatCurrency(Number(payment.amount))}</span>
                          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
                            {payment.method}
                          </span>
                          <PaymentState payment={payment} />
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {formatDate(payment.date)} · {payment.reference ?? 'No reference'}
                          {payment.collected_by ? ` · ${payment.collected_by}` : ''}
                        </div>
                      </div>
                      {canReversePayment && isActivePayment(payment) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => setReverseTarget(payment)}
                        >
                          {cancelled ? 'Refund' : 'Reverse'}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <Clock className="size-4 text-primary" />
              <CardTitle>Order history</CardTitle>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <p className="text-sm text-muted-foreground">No history yet.</p>
              ) : (
                <ol className="relative space-y-4 border-l border-border pl-5">
                  {events.map((event) => (
                    <li key={event.id} className="relative">
                      <span
                        className={cn(
                          'absolute -left-[26px] top-1 size-2.5 rounded-full border-2 border-background',
                          eventTones[event.type] ?? 'bg-primary',
                        )}
                      />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {eventLabels[event.type] ?? humanize(event.type)}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{formatDateTime(event.created_at)}</span>
                      </div>
                      {(event.from_value || event.to_value) &&
                        !['payment_recorded', 'payment_reversed'].includes(event.type) && (
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {event.from_value ? humanize(event.from_value) : 'New'} → {humanize(event.to_value)}
                          </div>
                        )}
                      {event.meta?.amount != null && (
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          Amount: {formatCurrency(Number(event.meta?.amount))}
                          {event.meta?.reference ? ` · ${String(event.meta.reference)}` : ''}
                        </div>
                      )}
                      {event.notes && <div className="mt-1 text-xs italic text-muted-foreground">“{event.notes}”</div>}
                      <div className="mt-0.5 text-[11px] text-muted-foreground/80">{event.user?.name ?? 'System'}</div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <UserRound className="size-4 text-primary" />
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <div className="font-medium text-foreground">{order.customer_name}</div>
                <div className="text-xs text-muted-foreground">{order.customer_phone || 'No phone'}</div>
                {order.contact?.address && <div className="mt-1 text-xs text-muted-foreground">{order.contact.address}</div>}
              </div>
              {order.contact && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => router.visit(`/contacts/${order.contact?.id}`)}
                >
                  Open contact
                </Button>
              )}

              <div>
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <Users className="size-3" /> Previous orders
                </div>
                {previousOrders.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No previous stitching orders.</p>
                ) : (
                  <ul className="space-y-1">
                    {previousOrders.map((previous) => (
                      <li key={previous.id}>
                        <button
                          type="button"
                          onClick={() => router.visit(`/stitching/orders/${previous.id}`)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-muted/50"
                        >
                          <span className="font-mono">{previous.order_number}</span>
                          <span className="text-muted-foreground">{formatCurrency(Number(previous.total_amount))}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Saved profiles
                </div>
                {profiles.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No saved measurement profiles.</p>
                ) : (
                  <ul className="space-y-1">
                    {profiles.map((profile) => (
                      <li key={profile.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate">{profile.name}</span>
                        <span className="shrink-0 text-muted-foreground">
                          {profile.garment_type_name ?? 'Custom'} · {profile.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <CalendarClock className="size-4 text-primary" />
              <CardTitle>Delivery &amp; production</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row label="Order date" value={formatDate(order.order_date)} />
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs text-muted-foreground">Expected delivery</span>
                <span className={cn('text-right text-sm', overdue && 'font-medium text-destructive')}>
                  {formatDate(order.expected_delivery_date)}
                </span>
              </div>
              {canOverrideDelivery && !terminal && (
                <Button variant="outline" size="sm" className="w-full" onClick={() => setDeliveryOpen(true)}>
                  Change delivery date
                </Button>
              )}
              <Row label="Priority" value={humanize(order.priority)} />
              <Row label="Production" value={humanize(order.production_status)} />
              <Row label="Delivered" value={order.delivered_at ? formatDateTime(order.delivered_at) : 'Not yet'} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserRound className="size-4 text-primary" />
                <CardTitle>Tailor</CardTitle>
              </div>
              {canAssignTailor && !terminal && (
                <Button variant="outline" size="sm" onClick={() => setTailorOpen(true)}>
                  {order.tailor_id ? 'Change' : 'Assign'}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="font-medium">{order.tailor?.name ?? order.tailor_name ?? 'Not assigned'}</div>
              {order.tailor_assigned_at && (
                <div className="text-xs text-muted-foreground">Assigned {formatDateTime(order.tailor_assigned_at)}</div>
              )}
              {order.tailor_notes && <p className="text-xs text-muted-foreground">{order.tailor_notes}</p>}
              {tailorHistory.length > 0 && (
                <ul className="space-y-1 border-t border-border pt-2 text-[11px] text-muted-foreground">
                  {tailorHistory.slice(0, 4).map((event) => (
                    <li key={event.id}>
                      {event.from_value ?? 'Unassigned'} → {event.to_value ?? 'Unassigned'} ·{' '}
                      {formatDate(event.created_at)}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <CircleDollarSign className="size-4 text-primary" />
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row
                label={order.stitching_charges_override ? 'Stitching charges (adjusted)' : 'Stitching charges'}
                value={formatCurrency(Number(order.stitching_charges))}
              />
              <Row label="Additional" value={formatCurrency(Number(order.additional_charges))} />
              <Row label="Discount" value={`− ${formatCurrency(Number(order.discount))}`} />
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                <span>Total</span>
                <span>{formatCurrency(Number(order.total_amount))}</span>
              </div>
              <Row label="Paid" value={formatCurrency(Number(order.paid_amount))} />
              <Row
                label="Outstanding"
                value={formatCurrency(Number(order.outstanding_balance))}
                className={Number(order.outstanding_balance) > 0 ? 'font-medium text-amber-600' : undefined}
              />
              {refundDueNumber > 0 && (
                <Row label="Refund due" value={formatCurrency(refundDueNumber)} className="font-medium text-destructive" />
              )}
              <div className="flex items-center justify-between pt-1">
                <PaymentStatusBadge status={order.payment_status} />
                {canRecordPayment && canSettle && (
                  <Button size="sm" onClick={() => setPaymentOpen(true)}>
                    Record payment
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {order.terms_snapshot && (
            <Card>
              <CardHeader>
                <CardTitle>Terms</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-xs text-muted-foreground">{order.terms_snapshot}</CardContent>
            </Card>
          )}
        </div>
      </div>

      <StatusDialog
        open={statusTarget !== null}
        onOpenChange={(value) => {
          if (!value) setStatusTarget(null)
        }}
        orderId={order.id}
        status={statusTarget}
      />
      <OverrideStatusDialog
        open={overrideOpen}
        onOpenChange={setOverrideOpen}
        orderId={order.id}
        statuses={statuses}
        current={order.production_status}
      />
      <TailorDialog
        open={tailorOpen}
        onOpenChange={setTailorOpen}
        orderId={order.id}
        tailors={tailors}
        currentTailorId={order.tailor_id}
        currentNotes={order.tailor_notes}
      />
      <RecordPaymentDialog
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        orderId={order.id}
        outstanding={order.outstanding_balance}
        methods={paymentMethods}
      />
      <CancelOrderDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        orderId={order.id}
        refundDue={refundDue}
      />
      <DeliveryDateDialog
        open={deliveryOpen}
        onOpenChange={setDeliveryOpen}
        orderId={order.id}
        currentDate={order.expected_delivery_date}
      />
      <ReversePaymentDialog
        open={reverseTarget !== null}
        onOpenChange={(value) => {
          if (!value) setReverseTarget(null)
        }}
        orderId={order.id}
        payment={reverseTarget}
        isRefund={cancelled}
      />
    </div>
  )
}

function StatusStepper({ statuses, current }: { statuses: StatusOption[]; current: string }) {
  const flow = statuses.filter((status) => status.value !== 'cancelled')
  const currentIndex = flow.findIndex((status) => status.value === current)
  const cancelled = current === 'cancelled'

  return (
    <ol className="flex items-center gap-1 overflow-x-auto pb-1">
      {flow.map((status, index) => {
        const done = !cancelled && currentIndex >= index
        const isCurrent = status.value === current
        return (
          <li key={status.value} className="flex min-w-0 flex-1 items-center gap-1">
            <div className="flex min-w-0 flex-col items-center gap-1 text-center">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full border text-[10px] font-semibold',
                  done
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground',
                  isCurrent && 'ring-2 ring-primary/30',
                )}
              >
                {index + 1}
              </span>
              <span className={cn('max-w-20 truncate text-[10px]', done ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                {status.label}
              </span>
            </div>
            {index < flow.length - 1 && <span className={cn('h-px flex-1', done ? 'bg-primary/50' : 'bg-border')} />}
          </li>
        )
      })}
    </ol>
  )
}

function PaymentState({ payment }: { payment: PaymentRow }) {
  const label = payment.reversal_of_id
    ? `Reversal of #${payment.reversal_of_id}`
    : payment.reversed_at
      ? 'Reversed'
      : 'Active'

  return (
    <span
      className={cn(
        'rounded-full px-1.5 py-0.5 text-[10px] font-medium uppercase',
        payment.reversal_of_id
          ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
          : payment.reversed_at
            ? 'bg-muted text-muted-foreground'
            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
      )}
    >
      {label}
    </span>
  )
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn('text-right text-sm', className)}>{value}</span>
    </div>
  )
}
