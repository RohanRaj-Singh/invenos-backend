import type { DocumentContext } from '@/domain/printing/context'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format'

type Row = Record<string, any>

interface StitchingBodyProps {
  ctx: DocumentContext
  /** A stitching order in the shape both the sample and a real order use. */
  transaction: Row
}

/**
 * The stitching receipt in the in-app print workspace and settings preview.
 *
 * Mirrors documents/stitching-receipt.blade.php (sheet) and
 * documents/thermal-stitching-receipt.blade.php (roll). A roll gets its own
 * narrow composition rather than a scaled-down sheet.
 */
export default function StitchingBody({ ctx, transaction: order }: StitchingBodyProps) {
  const visibility = ctx.config.visibility as Record<string, boolean>
  const show = (key: string, fallback = true) => visibility[key] ?? fallback
  const isRoll = ctx.paper.kind === 'roll' || ctx.layout === 'thermal'
  const refundDue = String(order.production_status ?? '') === 'cancelled' ? Number(order.paid_amount ?? 0) : 0

  return isRoll ? (
    <ThermalReceipt ctx={ctx} order={order} show={show} refundDue={refundDue} />
  ) : (
    <SheetReceipt ctx={ctx} order={order} show={show} refundDue={refundDue} />
  )
}

function SheetReceipt({
  ctx,
  order,
  show,
  refundDue,
}: {
  ctx: DocumentContext
  order: Row
  show: (key: string, fallback?: boolean) => boolean
  refundDue: number
}) {
  const b = ctx.branding
  const items = (order.items ?? []) as Row[]

  return (
    <div className="text-[11px] text-foreground">
      <div className="mb-3 h-1.5 w-full bg-primary" />

      <div className="flex items-start justify-between gap-4">
        <div className="max-w-[60%]">
          {show('show_business_logo') && b.business_logo && (
            <img src={b.business_logo} alt="" className="mb-1 max-h-12 object-contain" />
          )}
          {show('show_business_name') && (
            <div className="text-lg leading-tight font-bold">{b.business_name ?? 'Invenos'}</div>
          )}
          {show('show_business_address') && b.address && (
            <div className="text-[9px] text-muted-foreground">{b.address}</div>
          )}
          {show('show_business_phone') && b.phone && (
            <div className="text-[9px] text-muted-foreground">{b.phone}</div>
          )}
          {show('show_business_email') && b.email && (
            <div className="text-[9px] text-muted-foreground">{b.email}</div>
          )}
        </div>
        <div className="text-right">
          <div className="text-sm font-bold tracking-wider text-primary uppercase">Stitching Order</div>
          {show('show_document_number') && (
            <div className="mt-1 font-mono text-xs font-semibold">{order.order_number ?? 'SAMPLE-0001'}</div>
          )}
          {show('show_date') && <div className="text-[10px]">{formatDate(order.order_date)}</div>}
          {show('show_time') && order.created_at && (
            <div className="text-[10px] text-muted-foreground">{formatDateTime(order.created_at)}</div>
          )}
          <div className="text-[10px]">Priority: {titleCase(order.priority)}</div>
          {show('show_payment_status') && (
            <span className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase">
              {order.payment_status ?? 'unpaid'}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          {show('show_party_name') && (
            <>
              <div className="text-[8.5px] tracking-wider text-muted-foreground uppercase">Customer</div>
              <div className="text-[12px] font-bold">{order.customer_name ?? 'Sample Customer'}</div>
            </>
          )}
          {show('show_party_phone') && order.customer_phone && (
            <div className="text-[9.5px] text-muted-foreground">{order.customer_phone}</div>
          )}
          {show('show_party_address') && order.contact?.address && (
            <div className="text-[9.5px] text-muted-foreground">{order.contact.address}</div>
          )}
        </div>
        <div className="text-right">
          <div className="text-[8.5px] tracking-wider text-muted-foreground uppercase">Expected Delivery</div>
          <div className="text-[13px] font-bold">{formatDate(order.expected_delivery_date)}</div>
          <div className="text-[9.5px] text-muted-foreground">Order date: {formatDate(order.order_date)}</div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {items.map((item, index) => (
          <div key={index} className="rounded border border-border px-2.5 py-2">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="font-bold">{index + 1}. {item.garment_name}</span>
                <span className="ml-2 text-[9.5px] text-muted-foreground">
                  × {item.quantity} @ {formatCurrency(Number(item.unit_price ?? 0))}
                </span>
              </div>
              <span className="font-bold">{formatCurrency(Number(item.line_total ?? 0))}</span>
            </div>
            {(item.measurements ?? []).length > 0 && (
              <div className="mt-1 grid grid-cols-3 gap-x-3 gap-y-0.5 text-[9.5px]">
                {(item.measurements as Row[]).map((measurement, position) => (
                  <div key={position} className="flex justify-between gap-1 border-b border-dashed border-border/60">
                    <span className="truncate text-muted-foreground">{measurement.label}</span>
                    <span className="font-medium whitespace-nowrap">
                      {measurement.value} <span className="text-[8px] uppercase text-muted-foreground">{measurement.unit}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            {(item.fabric_description || item.design_notes || item.item_notes) && (
              <div className="mt-1 text-[9px] text-muted-foreground">
                {item.fabric_description && <div>Fabric: {item.fabric_description}</div>}
                {item.design_notes && <div>Design: {item.design_notes}</div>}
                {item.item_notes && <div>Notes: {item.item_notes}</div>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 ml-auto w-1/2 rounded border border-border px-3 py-2">
        <AmountRow label="Stitching charges" value={Number(order.stitching_charges ?? 0)} />
        <AmountRow label="Additional charges" value={Number(order.additional_charges ?? 0)} />
        {show('show_discount') && <AmountRow label="Discount" value={-Number(order.discount ?? 0)} />}
        <div className="mt-1 flex justify-between border-t border-border pt-1.5 text-[13px] font-bold">
          <span>Total</span>
          <span>{formatCurrency(Number(order.total_amount ?? 0))}</span>
        </div>
        <AmountRow label="Amount paid" value={Number(order.paid_amount ?? 0)} />
        <AmountRow label="Remaining" value={Number(order.outstanding_balance ?? 0)} />
        {refundDue > 0 && <AmountRow label="Refund due" value={refundDue} strong />}
      </div>

      {order.customer_instructions && (
        <div className="mt-3">
          <div className="text-[8.5px] tracking-wider text-muted-foreground uppercase">Customer Instructions</div>
          <div className="text-[9.5px]">{order.customer_instructions}</div>
        </div>
      )}

      {order.terms_snapshot && show('show_terms') && (
        <div className="mt-3 text-[9px] text-muted-foreground">
          <div className="text-[8.5px] tracking-wider uppercase">Terms &amp; Conditions</div>
          <div className="whitespace-pre-line">{order.terms_snapshot}</div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-8 text-center text-[9px] text-muted-foreground">
        <div className="border-t border-muted-foreground/50 pt-1">Customer Acknowledgment</div>
        <div className="border-t border-muted-foreground/50 pt-1">Authorized Signature</div>
      </div>

      {show('show_print_date') && (
        <div className="mt-3 text-center text-[8.5px] text-muted-foreground">
          Printed {formatDateTime(new Date().toISOString())}
        </div>
      )}
    </div>
  )
}

function ThermalReceipt({
  ctx,
  order,
  show,
  refundDue,
}: {
  ctx: DocumentContext
  order: Row
  show: (key: string, fallback?: boolean) => boolean
  refundDue: number
}) {
  const b = ctx.branding
  const items = (order.items ?? []) as Row[]

  return (
    <div className="text-[9px] leading-tight text-foreground">
      <div className="text-center">
        {show('show_business_logo') && b.business_logo && (
          <img src={b.business_logo} alt="" className="mx-auto mb-1 max-h-7 object-contain" style={{ width: `${ctx.config.branding.logo_width_mm}mm`, maxWidth: '90%' }} />
        )}
        {show('show_business_name') && <div className="text-[12px] font-bold">{b.business_name ?? 'Invenos'}</div>}
        {show('show_business_address') && b.address && <div className="text-[8px] text-muted-foreground">{b.address}</div>}
        {show('show_business_phone') && b.phone && <div className="text-[8px] text-muted-foreground">{b.phone}</div>}
        <div className="my-1.5 border-t border-dashed" />
        <div className="text-[8px] text-muted-foreground">STITCHING ORDER</div>
      </div>

      <div className="my-1.5 border-t border-solid border-gray-900" />

      <div className="space-y-0.5">
        <ThermalRow label="Order" value={order.order_number ?? 'SAMPLE-0001'} strong />
        <ThermalRow label="Date" value={formatDate(order.order_date)} />
        <ThermalRow label="Customer" value={order.customer_name ?? 'Sample Customer'} />
        {order.customer_phone && <ThermalRow label="Phone" value={order.customer_phone} />}
        <ThermalRow label="Delivery" value={formatDate(order.expected_delivery_date)} strong />
        <ThermalRow label="Priority" value={titleCase(order.priority)} />
        {String(order.production_status ?? '') === 'cancelled' && <ThermalRow label="Status" value="CANCELLED" strong />}
      </div>

      <div className="my-1.5 border-t border-solid border-gray-900" />

      <div className="space-y-1.5">
        {items.map((item, index) => (
          <div key={index}>
            <div className="flex items-baseline justify-between gap-1">
              <span className="font-bold break-words">
                {item.garment_name} × {item.quantity}
              </span>
              <span className="font-bold whitespace-nowrap">{formatCurrency(Number(item.line_total ?? 0))}</span>
            </div>
            {(item.measurements ?? []).map((measurement: Row, position: number) => (
              <div key={position} className="flex items-baseline justify-between gap-1">
                <span className="text-muted-foreground">{measurement.label}</span>
                <span>
                  {measurement.value} {measurement.unit}
                </span>
              </div>
            ))}
            {(item.fabric_description || item.design_notes) && (
              <div className="text-[8px] text-muted-foreground">
                {item.fabric_description && <span>Fabric: {item.fabric_description} </span>}
                {item.design_notes && <span>Design: {item.design_notes}</span>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="my-1.5 border-t border-solid border-gray-900" />

      <div className="space-y-0.5">
        <ThermalRow label="Stitching" value={formatCurrency(Number(order.stitching_charges ?? 0))} />
        {Number(order.additional_charges ?? 0) > 0 && (
          <ThermalRow label="Additional" value={formatCurrency(Number(order.additional_charges))} />
        )}
        {Number(order.discount ?? 0) > 0 && (
          <ThermalRow label="Discount" value={`−${formatCurrency(Number(order.discount))}`} />
        )}
        <div className="flex justify-between pt-0.5 text-[11.5px] font-bold">
          <span>TOTAL</span>
          <span>{formatCurrency(Number(order.total_amount ?? 0))}</span>
        </div>
        <ThermalRow label="Paid" value={formatCurrency(Number(order.paid_amount ?? 0))} />
        <ThermalRow label="Balance" value={formatCurrency(Number(order.outstanding_balance ?? 0))} strong />
        {refundDue > 0 && <ThermalRow label="Refund due" value={formatCurrency(refundDue)} strong />}
      </div>

      {order.customer_instructions && (
        <>
          <div className="my-1.5 border-t border-dashed" />
          <div className="text-[8px] text-muted-foreground">Instructions: {order.customer_instructions}</div>
        </>
      )}

      {order.terms_snapshot && show('show_terms') && (
        <>
          <div className="my-1.5 border-t border-dashed" />
          <div className="text-[8px] text-muted-foreground whitespace-pre-line">{order.terms_snapshot}</div>
        </>
      )}

      <div className="my-1.5 border-t border-dashed" />

      {show('show_footer_text') && ctx.config.text.footer_text && (
        <div className="text-center text-[8px] text-muted-foreground">{ctx.config.text.footer_text}</div>
      )}
      {show('show_print_date') && (
        <div className="mt-1 text-center text-[8px] text-muted-foreground">
          Printed {formatDateTime(new Date().toISOString())}
        </div>
      )}
    </div>
  )
}

function AmountRow({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'font-bold' : ''}`}>
      <span className="text-muted-foreground">{label}</span>
      <span>{formatCurrency(value)}</span>
    </div>
  )
}

function ThermalRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-1">
      <span className="text-muted-foreground">{label}</span>
      <span className={`text-right ${strong ? 'font-bold' : 'font-medium'}`}>{value}</span>
    </div>
  )
}

function titleCase(value: unknown): string {
  return String(value ?? '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}
