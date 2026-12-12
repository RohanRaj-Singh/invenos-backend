import { useEffect, useState } from 'react'
import { router } from '@inertiajs/react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { todayLocal } from './measurements'
import type { PaymentRow, StatusOption, TailorOption } from './types'

const textareaClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring'
const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring'

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
      {children}
      {error && <span className="block text-xs text-destructive">{error}</span>}
    </label>
  )
}

function useAction() {
  const [processing, setProcessing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const options = (onSuccess: () => void) => ({
    preserveScroll: true,
    onStart: () => setProcessing(true),
    onFinish: () => setProcessing(false),
    onSuccess,
    onError: (serverErrors: Record<string, string>) => setErrors(serverErrors),
  })

  return { processing, errors, setErrors, options }
}

interface BaseProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: number
}

export function StatusDialog({ open, onOpenChange, orderId, status }: BaseProps & { status: StatusOption | null }) {
  const [notes, setNotes] = useState('')
  const { processing, errors, setErrors, options } = useAction()

  useEffect(() => {
    if (open) {
      setNotes('')
      setErrors({})
    }
  }, [open, status?.value])

  if (!status) return null

  const submit = () =>
    router.post(
      `/stitching/orders/${orderId}/status`,
      { status: status.value, notes: notes || null },
      options(() => onOpenChange(false)),
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark as {status.label}</DialogTitle>
          <DialogDescription>The transition and the responsible user are recorded in the order history.</DialogDescription>
        </DialogHeader>
        <Field label="Notes (optional)" error={errors.status ?? errors.notes}>
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className={textareaClass} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={processing}>
            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function OverrideStatusDialog({
  open,
  onOpenChange,
  orderId,
  statuses,
  current,
}: BaseProps & { statuses: StatusOption[]; current: string }) {
  const choices = statuses.filter((status) => status.value !== 'cancelled' && status.value !== current)
  const [status, setStatus] = useState(choices[0]?.value ?? '')
  const [reason, setReason] = useState('')
  const { processing, errors, setErrors, options } = useAction()

  useEffect(() => {
    if (open) {
      setStatus(choices[0]?.value ?? '')
      setReason('')
      setErrors({})
    }
  }, [open])

  const submit = () =>
    router.post(
      `/stitching/orders/${orderId}/status`,
      { status, override: true, notes: reason },
      options(() => onOpenChange(false)),
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Override workflow</DialogTitle>
          <DialogDescription>
            Skips the normal transition graph. The override, reason and user are recorded in the order history.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="New status">
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={selectClass}>
              {choices.map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reason (required)" error={errors.status ?? errors.notes}>
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className={textareaClass} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={processing || reason.trim() === '' || status === ''}>
            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
            Override status
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function TailorDialog({
  open,
  onOpenChange,
  orderId,
  tailors,
  currentTailorId,
  currentNotes,
}: BaseProps & { tailors: TailorOption[]; currentTailorId: number | null; currentNotes: string | null }) {
  const [tailorId, setTailorId] = useState<string>(currentTailorId ? String(currentTailorId) : '')
  const [notes, setNotes] = useState(currentNotes ?? '')
  const { processing, errors, setErrors, options } = useAction()

  useEffect(() => {
    if (open) {
      setTailorId(currentTailorId ? String(currentTailorId) : '')
      setNotes(currentNotes ?? '')
      setErrors({})
    }
  }, [open, currentTailorId])

  const submit = () =>
    router.post(
      `/stitching/orders/${orderId}/tailor`,
      { tailor_id: tailorId === '' ? null : Number(tailorId), notes: notes || null },
      options(() => onOpenChange(false)),
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{currentTailorId ? 'Change tailor' : 'Assign tailor'}</DialogTitle>
          <DialogDescription>
            Only active members of this company can be assigned. Assignment grants no extra access.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="Tailor" error={errors.tailor_id}>
            <select value={tailorId} onChange={(event) => setTailorId(event.target.value)} className={selectClass}>
              <option value="">Unassigned</option>
              {tailors.map((tailor) => (
                <option key={tailor.id} value={tailor.id}>
                  {tailor.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Instructions (optional)">
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className={textareaClass} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={processing}>
            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
            Save assignment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  orderId,
  outstanding,
  methods,
}: BaseProps & { outstanding: string; methods: string[] }) {
  const [amount, setAmount] = useState(outstanding)
  const [method, setMethod] = useState(methods[0] ?? 'cash')
  const [date, setDate] = useState(todayLocal())
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey())
  const { processing, errors, setErrors, options } = useAction()

  useEffect(() => {
    if (open) {
      setAmount(outstanding)
      setMethod(methods[0] ?? 'cash')
      setDate(todayLocal())
      setReference('')
      setNotes('')
      setIdempotencyKey(newIdempotencyKey())
      setErrors({})
    }
  }, [open])

  const submit = () =>
    router.post(
      `/stitching/orders/${orderId}/payments`,
      {
        amount,
        method,
        date,
        reference: reference || null,
        notes: notes || null,
        idempotency_key: idempotencyKey,
      },
      options(() => onOpenChange(false)),
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>Outstanding balance: {outstanding}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount" error={errors.amount}>
              <Input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
            </Field>
            <Field label="Method" error={errors.method}>
              <select value={method} onChange={(event) => setMethod(event.target.value)} className={selectClass}>
                {methods.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date" error={errors.date}>
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
            <Field label="Reference (optional)">
              <Input value={reference} onChange={(event) => setReference(event.target.value)} />
            </Field>
          </div>
          <Field label="Notes (optional)">
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className={textareaClass} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={processing}>
            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
            Record payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function DeliveryDateDialog({
  open,
  onOpenChange,
  orderId,
  currentDate,
}: BaseProps & { currentDate: string | null }) {
  const [date, setDate] = useState(currentDate?.slice(0, 10) ?? '')
  const [reason, setReason] = useState('')
  const { processing, errors, setErrors, options } = useAction()

  useEffect(() => {
    if (open) {
      setDate(currentDate?.slice(0, 10) ?? '')
      setReason('')
      setErrors({})
    }
  }, [open, currentDate])

  const submit = () =>
    router.post(
      `/stitching/orders/${orderId}/delivery-date`,
      { expected_delivery_date: date, reason },
      options(() => onOpenChange(false)),
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change delivery date</DialogTitle>
          <DialogDescription>The previous date stays in the order history.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="New delivery date" error={errors.expected_delivery_date}>
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
          <Field label="Reason (required)" error={errors.reason}>
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2} className={textareaClass} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={processing || date === '' || reason.trim() === ''}>
            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
            Update date
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function CancelOrderDialog({ open, onOpenChange, orderId, refundDue }: BaseProps & { refundDue: string }) {
  const [reason, setReason] = useState('')
  const { processing, errors, setErrors, options } = useAction()

  useEffect(() => {
    if (open) {
      setReason('')
      setErrors({})
    }
  }, [open])

  const submit = () =>
    router.post(`/stitching/orders/${orderId}/cancel`, { reason }, options(() => onOpenChange(false)))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel order</DialogTitle>
          <DialogDescription>This cannot be undone and the order cannot be reopened.</DialogDescription>
        </DialogHeader>
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            Recorded payments are kept. Any money already collected becomes a customer credit / refund due
            {Number(refundDue) > 0 ? ` (${refundDue} at the moment)` : ''}. Refunding is a separate step.
          </span>
        </div>
        <Field label="Reason (required)" error={errors.reason ?? errors.order}>
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className={textareaClass} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Keep order
          </Button>
          <Button variant="destructive" onClick={submit} disabled={processing || reason.trim() === ''}>
            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
            Cancel order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ReversePaymentDialog({
  open,
  onOpenChange,
  orderId,
  payment,
  isRefund,
}: BaseProps & { payment: PaymentRow | null; isRefund: boolean }) {
  const [reason, setReason] = useState('')
  const { processing, errors, setErrors, options } = useAction()

  useEffect(() => {
    if (open) {
      setReason('')
      setErrors({})
    }
  }, [open, payment?.id])

  if (!payment) return null

  const submit = () =>
    router.post(
      `/stitching/orders/${orderId}/payments/${payment.id}/reverse`,
      { reason: reason || null },
      options(() => onOpenChange(false)),
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isRefund ? 'Refund payment' : 'Reverse payment'}</DialogTitle>
          <DialogDescription>
            A compensating ledger entry is written; the original payment is kept for the record.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{payment.reference ?? `Payment #${payment.id}`}</span>
            <span className="font-medium">{payment.amount}</span>
          </div>
        </div>
        <Field label="Reason (optional)" error={errors.payment ?? errors.reason}>
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2} className={textareaClass} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Keep payment
          </Button>
          <Button variant="destructive" onClick={submit} disabled={processing}>
            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
            {isRefund ? 'Refund' : 'Reverse'} payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
