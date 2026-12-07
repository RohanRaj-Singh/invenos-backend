import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { MobileFormField, MobileNumberInput } from '@/features/mobile'
import { ResponsiveFormSurface } from '@/features/mobile/ResponsiveFormSurface'
import { mapQuickProductResponse, type QuickProduct } from './quick-product'

interface QuickProductSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Unit label shown next to quantity, e.g. "Piece". */
  unitLabel?: string
  /** Prefills the price field; POS wants sale price, Purchase wants cost. */
  priceLabel?: string
  /**
   * Which price the typed amount is. POS records a selling price; Purchase
   * records a purchase cost. They are stored in different places, and reading
   * the wrong one is how a purchase cost used to be silently lost.
   */
  priceKind?: 'sale' | 'purchase'
  /** Prefill the name from whatever the operator searched for. */
  initialName?: string
  onCreated: (product: QuickProduct) => void
}

const DEFAULT_UNIT = 'piece'

/**
 * Minimal product creation for POS and Purchase Bill: a name is required, the
 * server derives the SKU, and stock is never touched. Creating a product mid
 * transaction must not require leaving the bill.
 */
export default function QuickProductSheet({
  open,
  onOpenChange,
  unitLabel = 'Piece',
  priceLabel = 'Selling price',
  priceKind = 'sale',
  initialName = '',
  onCreated,
}: QuickProductSheetProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', price: '' })

  useEffect(() => {
    if (open) setForm({ name: initialName, price: '' })
  }, [open, initialName])

  const reset = () => {
    setForm({ name: '', price: '' })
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
      const price = parseFloat(form.price) || 0

      // A purchase cost lives on the product's default purchase cost; a selling
      // price lives on the default selling unit. Sending one as the other is
      // how a typed purchase cost ended up on the selling unit and was then
      // read back as zero.
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        // base_unit_id is required by the same validator the full form uses.
        base_unit_id: DEFAULT_UNIT,
        track_inventory: true,
        selling_units: [
          { name: unitLabel, quantity: 1, sale_price: priceKind === 'sale' ? price : 0, is_default: true },
        ],
      }

      if (priceKind === 'purchase') {
        payload.default_purchase_cost = price
      }

      const response = await fetch('/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const first = body?.errors
          ? Object.values(body.errors as Record<string, string[]>)[0]?.[0]
          : body?.message
        throw new Error(first || 'Could not create the product')
      }

      const { product } = await response.json()
      const created = mapQuickProductResponse(product)

      onCreated(created)
      toast.success(`${created.name} added`)
      reset()
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the product')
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
      title="New product"
      description="Only the name is required. The current bill is kept and stock is not changed."
      footer={
        <Button
          type="button"
          className="mt-4 w-full"
          size="touch"
          disabled={saving}
          onClick={submit}
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? 'Saving…' : 'Save product'}
        </Button>
      }
    >
      <MobileFormField htmlFor="quick-product-name" label="Product name" required error={error ?? undefined}>
        <input
          id="quick-product-name"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          autoFocus
          className="h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:border-ring"
        />
      </MobileFormField>

      <MobileFormField
        htmlFor="quick-product-price"
        label={priceLabel}
        description={`Per ${unitLabel.toLowerCase()}. Can be changed on the bill.`}
      >
        <MobileNumberInput
          id="quick-product-price"
          value={form.price}
          onChange={(v) => setForm((f) => ({ ...f, price: v }))}
          inputMode="decimal"
          prefix="Rs."
        />
      </MobileFormField>
    </ResponsiveFormSurface>
  )
}
