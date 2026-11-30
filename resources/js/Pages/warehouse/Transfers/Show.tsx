import { Head, Link, router } from '@inertiajs/react'
import { ArrowLeft, Check, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const statusLabel: Record<string, string> = {
  sent: 'Waiting for confirmation',
  confirmed: 'Confirmed',
  cancelled: 'Reversed',
}

interface TransferItem {
  id: number
  line_number: number
  product_name: string
  source_sku: string
  source_unit_name: string
  entered_quantity: number | null
  entered_unit_name: string | null
  conversion_factor: number | null
  stock_unit_name: string
  quantity: number
  display_quantity: string
  transfer_unit_cost: number | null
  destination_unit_name: string | null
  destination_unit_factor: number | null
  destination_quantity: number
  destination_product: { id: number; name: string; sku: string | null } | null
}

interface Transfer {
  id: number
  transfer_number: string
  status: string
  notes: string | null
  total_transfer_value: number | null
  source: { id: number; name: string; code: string }
  destination: { id: number; name: string; code: string }
  created_by: string | null
  created_at: string
  sent_at: string | null
  confirmed_by: string | null
  confirmed_at: string | null
  items: TransferItem[]
  cancellation: { reason: string; cancelled_at: string } | null
}

interface ShowProps {
  transfer: Transfer
  can: { confirm: boolean; cancel: boolean }
}

export default function TransferShowPage({ transfer, can }: ShowProps) {
  const isReceiver = can.confirm || (transfer.confirmed_at !== null)
  const totalValue = transfer.items.reduce(
    (sum, item) => sum + item.quantity * (item.transfer_unit_cost ?? 0),
    0,
  )

  return (
    <>
      <Head title={`Transfer ${transfer.transfer_number}`} />
      <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6 lg:p-8">
        <Link href="/transfers" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Back to transfers
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-lg font-semibold tracking-tight sm:text-xl">{transfer.transfer_number}</h1>
              <StatusBadge status={transfer.status} />
            </div>
            <p className="mt-1 text-sm">
              {isReceiver ? 'From ' : 'To '}
              <span className="font-medium">
                {isReceiver ? transfer.source.name : transfer.destination.name}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {transfer.sent_at
                ? `Sent ${new Date(transfer.sent_at).toLocaleString()}`
                : `Created ${new Date(transfer.created_at).toLocaleDateString()}`}
              {transfer.created_by ? ` · by ${transfer.created_by}` : ''}
            </p>
            {transfer.confirmed_at && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Confirmed {new Date(transfer.confirmed_at).toLocaleString()}
                {transfer.confirmed_by ? ` by ${transfer.confirmed_by}` : ''}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {can.confirm && (
              <Button
                className="gap-1.5"
                onClick={() => router.post(`/transfers/${transfer.id}/confirm`, {}, { preserveScroll: true })}
              >
                <Check className="size-4" /> Confirm stock
              </Button>
            )}
            {can.cancel && (
              <Button
                variant="outline"
                className="gap-1.5 text-red-600"
                onClick={() => {
                  const reason = window.prompt('Reason for reversing this transfer?')
                  if (reason) router.post(`/transfers/${transfer.id}/cancel`, { reason }, { preserveScroll: true })
                }}
              >
                <RotateCcw className="size-4" /> Reverse
              </Button>
            )}
          </div>
        </div>

        <Card size="sm">
          <CardContent className="grid grid-cols-3 gap-3 p-4">
            <Metric label="Products" value={transfer.items.length.toLocaleString()} />
            <Metric
              label="Quantity"
              value={quantitySummary(transfer.items)}
            />
            <Metric
              label="Value"
              value={(transfer.total_transfer_value ?? totalValue).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            />
          </CardContent>
        </Card>

        {transfer.notes && (
          <Card size="sm">
            <CardContent className="p-3 text-sm text-muted-foreground">{transfer.notes}</CardContent>
          </Card>
        )}

        <div className="space-y-2">
          {transfer.items.map((item) => {
            const converted = item.destination_unit_name
              && item.destination_unit_name !== item.stock_unit_name
              && item.destination_unit_factor !== null

            return (
              <Card key={item.id} size="sm">
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.product_name}</p>
                    <p className="text-xs text-muted-foreground">{item.source_sku}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Sent {item.entered_unit_name
                        ? `${formatQuantity(item.entered_quantity ?? item.quantity)} ${item.entered_unit_name}`
                        : `${item.quantity.toLocaleString()} ${item.stock_unit_name}`}
                      {item.conversion_factor !== null
                        && item.conversion_factor !== 1
                        && ` = ${formatQuantity(item.quantity)} ${item.stock_unit_name}`}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-0.5 text-sm sm:items-end">
                    <span className="tabular-nums">{formatQuantity(item.quantity)} {item.stock_unit_name}</span>
                    {converted && (
                      <span className="text-xs text-muted-foreground">
                        Received as {formatQuantity(item.destination_quantity)} {item.destination_unit_name}
                      </span>
                    )}
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {item.transfer_unit_cost != null
                        ? `${Number(item.transfer_unit_cost).toLocaleString()} per ${item.stock_unit_name}`
                        : '—'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {transfer.cancellation && (
          <Card>
            <CardContent className="p-4">
              <h2 className="text-sm font-semibold">Reversed</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {transfer.cancellation.reason}
                {' · '}
                {new Date(transfer.cancellation.cancelled_at).toLocaleString()}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  )
}

function formatQuantity(value: number): string {
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 4 })
}

/** Different units cannot be added together, so total per unit instead. */
function quantitySummary(items: TransferItem[]): string {
  const totals = new Map<string, number>()

  items.forEach((item) => {
    const unit = item.stock_unit_name
    totals.set(unit, (totals.get(unit) ?? 0) + item.quantity)
  })

  return Array.from(totals.entries())
    .map(([unit, quantity]) => `${formatQuantity(quantity)} ${unit}`)
    .join(' · ')
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums">{value}</p>
    </div>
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
