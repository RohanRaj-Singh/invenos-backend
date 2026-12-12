import { useEffect, useState } from 'react'
import { router } from '@inertiajs/react'
import { Loader2, Plus, Save, Scissors, Truck, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CustomerPicker } from './CustomerPicker'
import { OrderItemEditor } from './OrderItemEditor'
import { garmentTypeFor, orderPreview, snapshotToFieldValues, toMeasurementRows, todayLocal } from './measurements'
import type {
  CustomerOption,
  GarmentType,
  MeasurementSnapshotRow,
  OrderItemState,
  ProfileOption,
  StatusOption,
  StitchingDefaults,
} from './types'

export interface EditOrderInitial {
  id: number
  order_number: string
  customer: { id: number | null; name: string; phone: string | null }
  order_date: string
  expected_delivery_date: string
  priority: string
  stitching_charges_override: string | null
  additional_charges: string
  discount: string
  customer_instructions: string | null
  internal_notes: string | null
  items: {
    id: number
    garment_type_id: number
    garment_name: string
    quantity: number
    unit_price: string
    additional_charges: string
    discount_amount: string
    measurement_profile_id: number | null
    measurements: MeasurementSnapshotRow[]
    fabric_description: string | null
    design_notes: string | null
    item_notes: string | null
  }[]
  update_url: string
  show_url: string
}

interface OrderFormProps {
  mode: 'create' | 'edit'
  garmentTypes: GarmentType[]
  defaults: StitchingDefaults
  paymentMethods: string[]
  priorities: StatusOption[]
  recentCustomers: CustomerOption[]
  lookupUrl: string
  profilesLookupUrl: string
  customerCreateUrl: string
  initial?: EditOrderInitial
}

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring'

function emptyItem(defaults: StitchingDefaults): OrderItemState {
  return {
    garment_type_id: '',
    quantity: 1,
    unit_price: defaults.stitching_charge ?? '0',
    additional_charges: '0',
    discount_amount: '0',
    measurement_profile_id: null,
    measurements: {},
    fabric_description: '',
    design_notes: '',
    item_notes: '',
    save_profile_name: '',
  }
}

function itemFromInitial(
  item: EditOrderInitial['items'][number],
  garmentTypes: GarmentType[],
): OrderItemState {
  const type = garmentTypeFor(garmentTypes, item.garment_type_id)

  return {
    garment_type_id: item.garment_type_id,
    garment_name: item.garment_name,
    quantity: item.quantity,
    unit_price: item.unit_price,
    additional_charges: item.additional_charges,
    discount_amount: item.discount_amount,
    measurement_profile_id: item.measurement_profile_id,
    measurements: type
      ? snapshotToFieldValues(type.fields, item.measurements)
      : Object.fromEntries(item.measurements.map((row) => [row.field_id, row.value])),
    fabric_description: item.fabric_description ?? '',
    design_notes: item.design_notes ?? '',
    item_notes: item.item_notes ?? '',
    save_profile_name: '',
    snapshot: item.measurements,
  }
}

export function OrderForm({
  mode,
  garmentTypes,
  defaults,
  paymentMethods,
  priorities,
  recentCustomers,
  lookupUrl,
  profilesLookupUrl,
  customerCreateUrl,
  initial,
}: OrderFormProps) {
  const [customer, setCustomer] = useState<CustomerOption | null>(
    initial?.customer.id
      ? { id: initial.customer.id, name: initial.customer.name, phone: initial.customer.phone ?? '' }
      : null,
  )
  const [orderDate, setOrderDate] = useState(initial?.order_date?.slice(0, 10) ?? todayLocal())
  const [priority, setPriority] = useState(initial?.priority ?? 'standard')
  const [deliveryDate, setDeliveryDate] = useState(initial?.expected_delivery_date?.slice(0, 10) ?? '')
  const [additionalCharges, setAdditionalCharges] = useState(initial?.additional_charges ?? '0')
  const [discount, setDiscount] = useState(initial?.discount ?? '0')
  // Empty means "use the garment line total"; the backend stores null then.
  const [stitchingOverride, setStitchingOverride] = useState(initial?.stitching_charges_override ?? '')
  const [instructions, setInstructions] = useState(initial?.customer_instructions ?? '')
  const [internalNotes, setInternalNotes] = useState(initial?.internal_notes ?? '')
  const [advanceAmount, setAdvanceAmount] = useState('0')
  const [advanceMethod, setAdvanceMethod] = useState(paymentMethods[0] ?? 'cash')
  const [advanceReference, setAdvanceReference] = useState('')
  const [items, setItems] = useState<OrderItemState[]>(
    initial ? initial.items.map((item) => itemFromInitial(item, garmentTypes)) : [emptyItem(defaults)],
  )
  const [profiles, setProfiles] = useState<ProfileOption[]>([])
  const [profilesLoading, setProfilesLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!customer) {
      setProfiles([])
      return
    }

    let active = true
    setProfilesLoading(true)

    fetch(`${profilesLookupUrl}?contact_id=${customer.id}`, { headers: { Accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('lookup failed'))))
      .then((payload: { profiles: ProfileOption[] }) => {
        if (active) setProfiles(payload.profiles)
      })
      .catch(() => {
        if (active) setProfiles([])
      })
      .finally(() => {
        if (active) setProfilesLoading(false)
      })

    return () => {
      active = false
    }
  }, [customer?.id, profilesLookupUrl])

  const selectCustomer = (next: CustomerOption | null) => {
    setCustomer(next)
    // Profile references belong to the previous customer; measurements do not.
    setItems((previous) => previous.map((item) => ({ ...item, measurement_profile_id: null })))
  }

  const updateItem = (index: number, patch: Partial<OrderItemState>) => {
    setItems((previous) => previous.map((item, position) => (position === index ? { ...item, ...patch } : item)))
  }

  const removeItem = (index: number) => {
    setItems((previous) => previous.filter((_, position) => position !== index))
  }

  const preview = orderPreview(
    items.map((item) => ({
      quantity: item.quantity,
      unit_price: item.unit_price,
      additional_charges: item.additional_charges,
      discount_amount: item.discount_amount,
    })),
    additionalCharges,
    discount,
    stitchingOverride,
  )

  const remaining = Math.max(0, Math.round((preview.total - (Number(advanceAmount) || 0) + Number.EPSILON) * 100) / 100)

  const submit = () => {
    setErrors({})

    if (!customer) {
      setErrors({ customer_id: 'Select a customer for this order.' })
      return
    }

    if (items.length === 0 || items.some((item) => item.garment_type_id === '')) {
      setErrors({ items: 'Every garment needs a garment type.' })
      return
    }

    const preparedItems = items.map((item) => {
      const fields = garmentTypeFor(garmentTypes, item.garment_type_id)?.fields ?? []

      return {
        garment_type_id: item.garment_type_id,
        quantity: item.quantity,
        unit_price: item.unit_price || '0',
        additional_charges: item.additional_charges || '0',
        discount_amount: item.discount_amount || '0',
        measurement_profile_id: item.measurement_profile_id,
        measurements: toMeasurementRows(fields, item.measurements),
        fabric_description: item.fabric_description || null,
        design_notes: item.design_notes || null,
        item_notes: item.item_notes || null,
        ...(mode === 'create' ? { save_profile_name: item.save_profile_name || null } : {}),
      }
    })

    const payload =
      mode === 'create'
        ? {
            customer_id: customer.id,
            order_date: orderDate,
            priority,
            expected_delivery_date: priority === 'custom' ? deliveryDate : null,
            stitching_charges_override: stitchingOverride.trim() || null,
            additional_charges: additionalCharges || '0',
            discount: discount || '0',
            customer_instructions: instructions || null,
            internal_notes: internalNotes || null,
            items: preparedItems,
            advance_amount: advanceAmount || '0',
            advance_method: advanceMethod,
            advance_reference: advanceReference || null,
          }
        : {
            stitching_charges_override: stitchingOverride.trim() || null,
            additional_charges: additionalCharges || '0',
            discount: discount || '0',
            customer_instructions: instructions || null,
            internal_notes: internalNotes || null,
            items: preparedItems,
          }

    const options = {
      preserveScroll: true,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onError: (serverErrors: Record<string, string>) => setErrors(serverErrors),
    }

    if (mode === 'edit' && initial?.update_url) {
      router.put(initial.update_url, payload, options)
    } else {
      router.post('/stitching/orders', payload, options)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <Scissors className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Stitching</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {mode === 'create' ? 'New Stitching Order' : `Edit ${initial?.order_number ?? 'Order'}`}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === 'create'
              ? 'Choose the customer, add each garment and confirm the measurements.'
              : 'Measurements edited here stay on this order. The saved profile is not changed.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.visit(mode === 'edit' && initial?.show_url ? initial.show_url : '/stitching/orders')}
          >
            Cancel
          </Button>
          <Button size="sm" className="gap-1.5 shadow-sm" onClick={submit} disabled={processing}>
            {processing ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            {processing ? 'Saving…' : mode === 'create' ? 'Create Order' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <Scissors className="size-4 text-primary" />
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent>
              <CustomerPicker
                value={customer}
                onChange={selectCustomer}
                recentCustomers={recentCustomers}
                lookupUrl={lookupUrl}
                createUrl={customerCreateUrl}
                error={errors.customer_id}
                disabled={mode === 'edit'}
              />
              {mode === 'edit' && (
                <p className="mt-2 text-xs text-muted-foreground">
                  The customer cannot be changed after an order is taken; the receivable belongs to them.
                </p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Garments</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setItems((previous) => [...previous, emptyItem(defaults)])}
              >
                <Plus className="size-3.5" />
                Add garment
              </Button>
            </div>

            {errors.items && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {errors.items}
              </div>
            )}

            {garmentTypes.length === 0 && (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No garment types are configured yet. Add them in Stitching → Garment Types first.
              </div>
            )}

            {items.map((item, index) => (
              <OrderItemEditor
                key={index}
                index={index}
                item={item}
                garmentTypes={garmentTypes}
                profiles={profiles}
                customerSelected={customer !== null}
                mode={mode}
                errors={errors}
                onChange={(patch) => updateItem(index, patch)}
                onRemove={() => removeItem(index)}
                canRemove={items.length > 1}
              />
            ))}

            {customer && profilesLoading && (
              <p className="text-xs text-muted-foreground">Loading saved measurement profiles…</p>
            )}
          </div>

          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <Scissors className="size-4 text-primary" />
              <CardTitle>Instructions</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Customer instructions</span>
                <textarea
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
                  placeholder="Style, fitting or fabric instructions from the customer…"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Internal notes</span>
                <textarea
                  value={internalNotes}
                  onChange={(event) => setInternalNotes(event.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
                  placeholder="Visible to staff only…"
                />
              </label>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <Truck className="size-4 text-primary" />
              <CardTitle>Delivery</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Order date</span>
                <Input
                  type="date"
                  value={orderDate}
                  onChange={(event) => setOrderDate(event.target.value)}
                  disabled={mode === 'edit'}
                />
              </label>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Priority</span>
                {mode === 'edit' ? (
                  <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    {priorities.find((option) => option.value === priority)?.label ?? priority}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {priorities.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPriority(option.value)}
                        className={cn(
                          'rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                          priority === option.value
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {priority === 'custom' ? (
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground">Expected delivery date *</span>
                  <Input
                    type="date"
                    value={deliveryDate}
                    min={orderDate}
                    onChange={(event) => setDeliveryDate(event.target.value)}
                    disabled={mode === 'edit'}
                  />
                </label>
              ) : (
                <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  {mode === 'edit'
                    ? `Expected delivery: ${initial?.expected_delivery_date?.slice(0, 10) ?? '—'}`
                    : 'The delivery date is calculated from the shop’s working days.'}
                </p>
              )}
              {errors.expected_delivery_date && (
                <p className="text-xs text-destructive">{errors.expected_delivery_date}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2">
              <Wallet className="size-4 text-primary" />
              <CardTitle>Charges &amp; Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5 rounded-lg bg-muted/40 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Stitching</span>
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={stitchingOverride}
                      onChange={(event) => setStitchingOverride(event.target.value)}
                      placeholder={String(preview.lineSum)}
                      className="h-7 w-24 text-right"
                      aria-label="Stitching charges"
                    />
                    {stitchingOverride.trim() !== '' && (
                      <button
                        type="button"
                        onClick={() => setStitchingOverride('')}
                        className="text-[10px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                      >
                        reset
                      </button>
                    )}
                  </div>
                </div>
                {stitchingOverride.trim() !== '' && (
                  <p className="text-right text-[10px] text-muted-foreground">
                    Garment total {formatCurrency(preview.lineSum)} - empty the field to use it.
                  </p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Additional</span>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={additionalCharges}
                    onChange={(event) => setAdditionalCharges(event.target.value)}
                    className="h-7 w-24 text-right"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Discount</span>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={discount}
                    onChange={(event) => setDiscount(event.target.value)}
                    className="h-7 w-24 text-right"
                  />
                </div>
                <div className="flex justify-between border-t border-border pt-1.5 text-base font-semibold">
                  <span>Total</span>
                  <span>{formatCurrency(preview.total)}</span>
                </div>
                <p className="text-[10px] text-muted-foreground">Preview only – the server recalculates every amount.</p>
              </div>
              {errors.discount && <p className="text-xs text-destructive">{errors.discount}</p>}
              {errors.stitching_charges_override && (
                <p className="text-xs text-destructive">{errors.stitching_charges_override}</p>
              )}
              {errors.additional_charges && <p className="text-xs text-destructive">{errors.additional_charges}</p>}

              {mode === 'create' && (
                <>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-muted-foreground">Advance payment</span>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={advanceAmount}
                      onChange={(event) => setAdvanceAmount(event.target.value)}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-muted-foreground">Method</span>
                      <select
                        value={advanceMethod}
                        onChange={(event) => setAdvanceMethod(event.target.value)}
                        className={selectClass}
                      >
                        {paymentMethods.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-muted-foreground">Reference</span>
                      <Input
                        value={advanceReference}
                        onChange={(event) => setAdvanceReference(event.target.value)}
                        placeholder="Optional"
                      />
                    </label>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Balance after advance</span>
                    <span className="font-medium">{formatCurrency(remaining)}</span>
                  </div>
                  {errors.advance_amount && <p className="text-xs text-destructive">{errors.advance_amount}</p>}
                  {errors.amount && <p className="text-xs text-destructive">{errors.amount}</p>}
                  {errors.advance_method && <p className="text-xs text-destructive">{errors.advance_method}</p>}
                  {errors.method && <p className="text-xs text-destructive">{errors.method}</p>}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
