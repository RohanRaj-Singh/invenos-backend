import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { MobileFormField, MobileNumberInput } from '@/features/mobile'
import { ResponsiveFormSurface } from '@/features/mobile/ResponsiveFormSurface'

export type PartyRole = 'customer' | 'supplier'

export interface CreatedParty {
  id: string
  name: string
  phone: string
  /** Balance owed by the party. 0 for a freshly created record. */
  currentBalance: number
}

interface InlinePartyFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  role: PartyRole
  /** Prefill from whatever the operator typed into the party search. */
  initialName?: string
  onCreated: (party: CreatedParty) => void
}

const COPY: Record<PartyRole, { title: string; description: string; submit: string; noun: string }> = {
  customer: {
    title: 'New customer',
    description: 'Only the name is required. The current sale is kept.',
    submit: 'Save customer',
    noun: 'customer',
  },
  supplier: {
    title: 'New supplier',
    description: 'Only the name is required. The current bill is kept.',
    submit: 'Save supplier',
    noun: 'supplier',
  },
}

/**
 * Create a customer or a supplier from inside a transaction.
 *
 * Both screens needed the same thing — a name-only party form that posts to
 * `/contacts`, keeps the current cart, and selects the new record — but each
 * had its own copy. One implementation, one contract, one place for the
 * validation errors to be shown.
 *
 * The server is the authority on company scoping and permissions; this only
 * sends the minimum a till needs (a name) and reads back the record it
 * created.
 */
export function InlinePartyForm({
  open,
  onOpenChange,
  role,
  initialName = '',
  onCreated,
}: InlinePartyFormProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', address: '' })

  const copy = COPY[role]

  useEffect(() => {
    if (open) setForm({ name: initialName, phone: '', address: '' })
  }, [open, initialName])

  const reset = () => {
    setForm({ name: '', phone: '', address: '' })
    setError(null)
  }

  const submit = async () => {
    if (!form.name.trim()) {
      setError('Name is required')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const response = await fetch('/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          type: 'person',
          roles: [role],
          // A supplier is money we owe; a customer is money owed to us. The
          // server stores this as the opening balance type.
          balance_type: role === 'supplier' ? 'payable' : 'receivable',
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim() || null,
        }),
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const first = body?.errors
          ? Object.values(body.errors as Record<string, string[]>)[0]?.[0]
          : body?.message
        throw new Error(first || `Could not create the ${copy.noun}`)
      }

      const { contact, duplicate } = await response.json()

      onCreated({
        id: String(contact.id),
        name: contact.name,
        phone: contact.phone || '',
        // A brand new party has no balance. The create response does not carry
        // one, so it is read as 0 rather than as undefined.
        currentBalance: Number(contact.current_balance ?? 0),
      })

      // The phone already belonged to someone: the cashier is now working with
      // an existing customer, and must not be told a new one was made.
      if (duplicate) {
        toast.info(`${contact.name} is already in your contacts — selected for you.`)
      } else {
        toast.success(`${contact.name} added`)
      }

      reset()
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : `Could not create the ${copy.noun}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <ResponsiveFormSurface
      open={open}
      onOpenChange={(next) => {
        if (!next) reset()
        onOpenChange(next)
      }}
      title={copy.title}
      description={copy.description}
      footer={
        <Button
          type="button"
          className="mt-4 w-full"
          size="touch"
          disabled={saving}
          onClick={submit}
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? 'Saving…' : copy.submit}
        </Button>
      }
    >
      <MobileFormField htmlFor={`new-${role}-name`} label="Name" required error={error ?? undefined}>
        <input
          id={`new-${role}-name`}
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          autoFocus
          className="h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:border-ring"
        />
      </MobileFormField>

      <MobileFormField htmlFor={`new-${role}-phone`} label="Phone" description="Optional">
        <MobileNumberInput
          id={`new-${role}-phone`}
          value={form.phone}
          onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
          inputMode="tel"
        />
      </MobileFormField>

      <MobileFormField htmlFor={`new-${role}-address`} label="Address" description="Optional">
        <input
          id={`new-${role}-address`}
          value={form.address}
          onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          className="h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:border-ring"
        />
      </MobileFormField>
    </ResponsiveFormSurface>
  )
}
