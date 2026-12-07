import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import {
  Plus,
  Trash2,
  X,
  CheckCircle2,
  Store,
  ChevronDown,
  ChevronRight,
  ChevronDown as ChevronDownIcon,
  Search,
  Phone,
  Printer,
  ArrowRight,
  Keyboard,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/format'
import { router, usePage } from '@inertiajs/react'
import { calculateSellingUnitCost, calculateMargin } from '@/lib/product-adapter'
import { getUnit } from '@/lib/units'
import { computeTenderSummary, resolveTendered } from '@/domain/transactions/payment-domain'
import { roundQuantity } from '@/domain/products/unit-quantity'
import {
  computeDiscountedLineTotal,
  isLineDiscounted,
  NO_LINE_DISCOUNT,
  type LineDiscount,
} from '@/domain/transactions/line-discount'
import {
  buildUnitChoices,
  stepForChoice,
  switchUnit,
  baseUnitName,
} from '@/domain/products/unit-selection'
import { TransactionSearchBar } from '@/features/transactions/search/SearchBar'
import type { TransactionSearchBarHandle } from '@/features/transactions/search/SearchBar'
import { useKeyboardShortcuts } from '@/features/transactions/keyboard/useKeyboardShortcuts'
import { ShortcutHint } from '@/features/transactions/keyboard/ShortcutHint'
import { PaymentPanel } from '@/features/transactions/payment/PaymentPanel'
import { ConfirmTransactionDialog } from '@/features/transactions/dialogs/ConfirmDialog'
import { DiscountInput } from '@/features/transactions/cart/DiscountInput'
import { TransactionSummary } from '@/features/transactions/cart/CartSummary'
import { LineDiscountEditor } from '@/features/transactions/cart/LineDiscountEditor'
import ShortcutHelpDialog, { PARTY_SHORTCUT, QUANTITY_SHORTCUT } from '@/features/transactions/keyboard/ShortcutHelpDialog'
import { ConfirmClearDialog } from '@/features/transactions/dialogs/ClearConfirmDialog'
import { toast } from 'sonner'
import type { PaymentMethod } from '@/types'
import MobileCartList from '@/features/billing/MobileCartList'
import { MobileStickyActions, MobileBottomSheet, MobilePageContainer, MobileEmptyState } from '@/features/mobile'
import { MobileCartActions } from '@/features/billing/MobileCartActions'
import MobilePaymentDrawer from '@/features/billing/MobilePaymentDrawer'
import QuickProductSheet from '@/features/products/QuickProductSheet'
import { PartyPicker, type PartyOption } from '@/features/transactions/party/PartyPicker'
import { TransactionItemRow, type TransactionLine } from '@/features/transactions/cart/TransactionItemRow'
import { usePermission } from '@/features/auth/PermissionGuard'

function createCheckoutKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

// The bill is not saved server-side until submit, so an accidental navigation
// (or opening a contact page in the same tab) must not silently discard it.
const CART_KEY = 'invenos-purchase-cart'
const CART_META_KEY = 'invenos-purchase-meta'

interface PersistedPurchaseMeta {
  supplierId: string | null
  discount: number
  /** Percentage as typed. Separate from the rupee amount. */
  discountPercent: string
  discountMode: 'flat' | 'pct'
  amountPaid: string
  paymentMethod: string
  date: string
}

function saveCartState(cart: PurchaseItem[], meta: PersistedPurchaseMeta) {
  try {
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart))
    sessionStorage.setItem(CART_META_KEY, JSON.stringify(meta))
  } catch { /* quota exceeded */ }
}

function loadCartState(): { cart: PurchaseItem[]; meta: PersistedPurchaseMeta } | null {
  try {
    const cartRaw = sessionStorage.getItem(CART_KEY)
    const metaRaw = sessionStorage.getItem(CART_META_KEY)
    if (!cartRaw) return null
    return {
      cart: JSON.parse(cartRaw) as PurchaseItem[],
      meta: metaRaw ? JSON.parse(metaRaw) as PersistedPurchaseMeta : null as any,
    }
  } catch { return null }
}

function clearCartState() {
  sessionStorage.removeItem(CART_KEY)
  sessionStorage.removeItem(CART_META_KEY)
}

// ─── Purchase CartItem ───────────────────────────────────────

interface PurchaseItem {
  id: string
  productId: string
  productName: string
  purchasePackName: string
  purchasePackQty: number
  purchaseQuantity: number
  baseUnitId: string
  baseUnitName: string
  unitCost: number
  totalCost: number
  unitId: string
}

// ─── Main Page ───────────────────────────────────────────────

export default function PurchaseBillPage() {
  const [supplier, setSupplier] = useState<PartyOption | null>(null)
  const [cart, setCart] = useState<PurchaseItem[]>([])
  const [search, setSearch] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [amountPaid, setAmountPaid] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [showConfirm, setShowConfirm] = useState(false)
  const [showMobilePayment, setShowMobilePayment] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [receiptId, setReceiptId] = useState('')
  // Captured before the cart is cleared: the success card used to recompute the
  // total from an empty cart and always showed Rs. 0.
  const [receiptTotal, setReceiptTotal] = useState(0)
  const [receiptCount, setReceiptCount] = useState(0)
  // Survives a retry so a double tap replays the first bill instead of creating
  // a second one.
  const [checkoutKey, setCheckoutKey] = useState<string | null>(null)
  const [discount, setDiscount] = useState(0)
  // The percentage as typed. It is NOT the rupee amount: the two used to share
  // one variable, which made a 10% discount read as "Rs. 10" on mobile.
  const [discountPercent, setDiscountPercent] = useState('')
  // Mobile discount surface; the desktop summary edits inline.
  const [discountSummaryOpen, setDiscountSummaryOpen] = useState(false)
  const [discountMode, setDiscountMode] = useState<'flat' | 'pct'>('flat')
  const [costOverrides, setCostOverrides] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)
  const [editingCost, setEditingCost] = useState<string | null>(null)
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const editInputRef = useRef<HTMLInputElement>(null)
  const searchBarRef = useRef<TransactionSearchBarHandle>(null)
  const partyPickerRef = useRef<HTMLDivElement>(null)

  const { props: inertiaProps } = usePage()
  const rawProducts = (inertiaProps as any).products || []
  // Inline-created records. Inertia props only refresh on a page visit, so a
  // locally created supplier or product must be held in state to be usable.
  const [createdSupplierList, setCreatedSupplierList] = useState<PartyOption[]>([])
  const [createdProducts, setCreatedProducts] = useState<any[]>([])
  const [showQuickProduct, setShowQuickProduct] = useState(false)
  const [quickProductName, setQuickProductName] = useState('')
  const [showShortcuts, setShowShortcuts] = useState(false)
  const canCreateContact = usePermission('contacts', 'create')
  const canCreateProduct = usePermission('products', 'create')

  const normalizePurchaseProduct = useCallback((p: any) => ({
    ...p,
    id: p.id,
    name: p.name, sku: p.sku, barcode: p.barcode,
    category: p.category || p.category_id,
    baseUnitId: String(p.base_unit_id || p.baseUnitId || 'piece'),
    baseUnit: p.base_unit_id,
    stockQuantity: p.stock_quantity ?? p.stockQuantity ?? 0,
    lowStockThreshold: p.low_stock_threshold ?? p.lowStockThreshold ?? 10,
    trackInventory: p.track_inventory !== false,
    sellingUnits: (p.selling_units || p.sellingUnits || []).map((u: any) => ({
      ...u, id: u.id, name: u.name, quantity: u.quantity || 1,
      salePrice: u.sale_price ?? u.salePrice ?? 0, isDefault: u.is_default ?? u.isDefault ?? false,
      unitId: String(u.unit_id ?? u.unitId ?? ''),
      purchaseCost: u.purchase_cost ?? u.purchaseCost ?? null,
    })),
    purchaseConfig: {
      name: p.selling_units?.[0]?.name || p.sellingUnits?.[0]?.name || 'Pack',
      quantity: p.selling_units?.[0]?.quantity || p.sellingUnits?.[0]?.quantity || 1,
      cost: p.default_purchase_cost ?? p.purchaseCost ?? p.last_purchase_cost ?? 0,
    },
  }), [])

  // Normalize backend snake_case → prototype camelCase.
  // Archived products can't be purchased — dropped here so `.find()` lookups miss them too.
  const products = useMemo(
    () => [
      ...rawProducts.filter((p: any) => !p.archived_at).map(normalizePurchaseProduct),
      ...createdProducts,
    ],
    [rawProducts, createdProducts, normalizePurchaseProduct],
  )

  const suppliers: PartyOption[] = useMemo(() => ([
    ...((inertiaProps as any).suppliers || []).map((s: any) => ({
      id: String(s.id),
      name: s.name,
      phone: s.phone || '',
      currentBalance: s.current_balance ?? s.opening_balance ?? 0,
    })),
    ...createdSupplierList,
  ]), [inertiaProps, createdSupplierList])

  // ── Filtered products ──
  const filteredProducts = useMemo(() => {
    if (!search.trim()) return []
    const q = search.toLowerCase()
    return products
      .filter((p: any) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        ((p.category?.name || p.category || '') + '').toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [search, products])

  // ── Totals ──
  const effectiveCost = useCallback(
    (item: PurchaseItem) => costOverrides[item.productId] ?? item.unitCost,
    [costOverrides],
  )

  // Per-line discounts. A purchase line can be discounted by a percentage or a
  // flat amount; the server recomputes both and applies them to the bill.
  const [lineDiscounts, setLineDiscounts] = useState<Record<string, LineDiscount>>({})
  const [discountLineId, setDiscountLineId] = useState<string | null>(null)

  const subtotal = useMemo(
    () => cart.reduce(
      (s, c) => s + computeDiscountedLineTotal(effectiveCost(c) * c.purchaseQuantity, lineDiscounts[c.productId]),
      0,
    ),
    [cart, effectiveCost, lineDiscounts],
  )
  const grandTotal = useMemo(() => Math.max(0, subtotal - discount), [subtotal, discount])

  // A retry must replay the same bill, but an edited bill is a new intent: drop
  // the key so the next submit is not rejected as a conflicting duplicate.
  const purchaseIntentSignature = useMemo(() => JSON.stringify({
    supplierId: supplier?.id ?? null,
    cst: cart.map((c) => [
      c.productId,
      c.purchasePackQty,
      c.purchaseQuantity,
      costOverrides[c.productId] ?? c.unitCost,
      lineDiscounts[c.productId]?.mode ?? 'pct',
      lineDiscounts[c.productId]?.value ?? 0,
    ]),
    discount,
    amountPaid,
    paymentMethod,
  }), [supplier, cart, costOverrides, lineDiscounts, discount, amountPaid, paymentMethod])
  const intentSignatureRef = useRef('')

  useEffect(() => {
    if (intentSignatureRef.current !== '' && intentSignatureRef.current !== purchaseIntentSignature) {
      setCheckoutKey(null)
    }
    intentSignatureRef.current = purchaseIntentSignature
  }, [purchaseIntentSignature])

  // ── Cart persistence ──
  const restoredRef = useRef(false)

  useEffect(() => {
    if (restoredRef.current) return
    restoredRef.current = true

    const saved = loadCartState()
    if (!saved || saved.cart.length === 0) return

    setCart(saved.cart)
    if (saved.meta) {
      if (saved.meta.supplierId) {
        const match = suppliers.find((s) => String(s.id) === saved.meta.supplierId)
        if (match) setSupplier(match)
      }
      setDiscount(saved.meta.discount ?? 0)
      setDiscountPercent(saved.meta.discountPercent ?? '')
      if (saved.meta.discountMode) setDiscountMode(saved.meta.discountMode)
      setAmountPaid(saved.meta.amountPaid ?? '')
      if (saved.meta.paymentMethod) setPaymentMethod(saved.meta.paymentMethod as PaymentMethod)
      if (saved.meta.date) setDate(saved.meta.date)
    }
  }, [suppliers])

  useEffect(() => {
    // Nothing to keep while the bill is empty.
    if (cart.length === 0) return
    saveCartState(cart, {
      supplierId: supplier ? String(supplier.id) : null,
      discount,
      discountPercent,
      discountMode,
      amountPaid,
      paymentMethod,
      date,
    })
  }, [cart, supplier, discount, discountPercent, discountMode, amountPaid, paymentMethod, date])

  // The bill is only persisted in the browser, so a navigation would lose it.
  useEffect(() => {
    if (cart.length === 0) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [cart.length])

  // ── Stock labels ──
  const getStockLabel = useCallback(
    (productId: string) => {
      const product = products.find((p: any) => String(p.id) === String(productId))
      return {
        qty: product?.stockQuantity ?? 0,
        lowStock: product?.lowStockThreshold ?? 10,
      }
    },
    [products],
  )

  const toggleExpand = useCallback((itemId: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev)
      if (next.has(itemId)) {
        next.delete(itemId)
      } else {
        next.add(itemId)
      }
      return next
    })
  }, [])

  // ── Cost editing ──
  const startEditCost = useCallback((itemId: string, productId: string, currentCost: number) => {
    setEditingCost(itemId)
    setEditingProductId(productId)
    setEditValue(String(costOverrides[productId] ?? currentCost))
  }, [costOverrides])

  const commitCost = useCallback(() => {
    if (editingProductId) {
      const val = parseFloat(editValue)
      if (!isNaN(val) && val > 0) {
        setCostOverrides((prev) => ({ ...prev, [editingProductId]: val }))
      }
    }
    setEditingCost(null)
    setEditingProductId(null)
    setEditValue('')
  }, [editingProductId, editValue])

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') commitCost()
    if (e.key === 'Escape') { setEditingCost(null); setEditValue('') }
  }

  useEffect(() => { if (editingCost) editInputRef.current?.focus() }, [editingCost])

  /**
   * The unit options for a line.
   *
   * A purchase is received in a pack: "Carton of 24" or "50 kg Bag". The base
   * unit and the measurement options are added when they add something the
   * pack does not already cover, so a simple pack is not followed by a
   * confusing list of near-duplicate choices.
   */
  const getUnitChoices = useCallback(
    (item: PurchaseItem) => {
      const product = products.find((p: any) => String(p.id) === String(item.productId))
      if (!product) return []

      const pc = product.purchaseConfig
      const baseId = String(product.baseUnitId || 'piece')

      const primary = [
        {
          id: 'purchase-pack',
          label: pc?.name || 'Purchase Pack',
          factor: pc?.quantity && pc.quantity > 0 ? Number(pc.quantity) : 1,
          price: Number(pc?.cost) || 0,
        },
      ]

      return buildUnitChoices({
        primary,
        baseUnitId: baseId,
        baseUnitName: baseUnitName(baseId),
        includeBaseUnit: true,
      })
    },
    [products],
  )

  /**
   * Switch a line to a different unit, keeping the amount received constant.
   *
   * 2 cartons of 24 must become 48 pieces, not 2 pieces.
   */
  const handleChangeUnit = useCallback(
    (itemId: string, unitId: string) => {
      const item = cart.find((c) => c.id === itemId)
      if (!item) return

      const choices = getUnitChoices(item)
      const choice = choices.find((c) => c.id === unitId)
      if (!choice) return

      const currentCost = costOverrides[item.productId] ?? item.unitCost

      setCart((prev) => prev.map((c) => {
        if (c.id !== itemId) return c

        const next = switchUnit(
          {
            quantity: c.purchaseQuantity,
            factor: c.purchasePackQty,
            price: currentCost,
          },
          choice,
        )

        return {
          ...c,
          unitId: next.unitId,
          purchasePackName: next.label,
          purchasePackQty: next.factor,
          purchaseQuantity: next.quantity,
          unitCost: next.price,
          totalCost: next.quantity * next.price,
        }
      }))

      // A hand-typed cost belongs to the old unit, so it no longer applies.
      setCostOverrides((prev) => { const r = { ...prev }; delete r[item.productId]; return r })
    },
    [cart, getUnitChoices, costOverrides],
  )

  // ── Add to cart ──
  const addToCart = useCallback((product: { id: string; name: string; sku: string; category: string; baseUnitId: string; purchaseConfig?: any }) => {
    // A just-created product is not in `products` until React commits the
    // state update, so fall back to the normalized object handed to us.
    const raw = products.find((p: any) => String(p.id) === String(product.id)) ?? product

    const pc = raw.purchaseConfig || { name: 'Pack', quantity: 1, cost: 0 }
    const unitId = raw.baseUnitId || 'piece'
    const baseUnitDef = getUnit(unitId) || { id: 'piece', name: 'Piece', measurementType: 'count' as const, baseFactor: 1, baseUnitId: 'piece' }
    const packName = pc.name || `${pc.quantity} ${baseUnitDef.name}`

    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id)
      if (existing) {
        return prev.map((c) =>
          c.productId === product.id
            ? { ...c, purchaseQuantity: c.purchaseQuantity + 1, totalCost: (c.purchaseQuantity + 1) * c.unitCost }
            : c
        )
      }
      const item: PurchaseItem = {
        id: `pbi-${Date.now()}`,
        productId: raw.id,
        productName: raw.name,
        purchasePackName: packName,
        purchasePackQty: pc.quantity,
        purchaseQuantity: 1,
        baseUnitId: raw.baseUnitId,
        baseUnitName: baseUnitDef.name,
        unitCost: pc.cost,
        totalCost: pc.cost,
        unitId: 'purchase-pack',
      }
      return [...prev, item]
    })
    setSearch('')
    setShowResults(false)
    searchBarRef.current?.focus()
  }, [products])

  const updateQuantity = useCallback((itemId: string, delta: number) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.id !== itemId) return c
        // Round: a fractional step accumulates float noise (0.3 - 0.1).
        const n = roundQuantity(c.purchaseQuantity + delta)
        if (n <= 0) return null
        return { ...c, purchaseQuantity: n, totalCost: n * c.unitCost }
      }).filter(Boolean) as PurchaseItem[]
    )
  }, [])

  /**
   * The quantity step for a line, derived from what one pack actually holds.
   */
  const stepFor = useCallback(
    (item: PurchaseItem) => {
      const choices = getUnitChoices(item)
      const choice = choices.find((c) => c.id === item.unitId) ?? choices[0]
      return choice ? stepForChoice(choice) : 1
    },
    [getUnitChoices],
  )

  const removeItem = useCallback((itemId: string) => {
    const item = cart.find((c) => c.id === itemId)
    setCart((prev) => prev.filter((c) => c.id !== itemId))
    // A removed line's discount must not leak onto a re-added one.
    if (item) {
      setLineDiscounts((prev) => {
        const r = { ...prev }
        delete r[item.productId]
        return r
      })
      setCostOverrides((prev) => {
        const r = { ...prev }
        delete r[item.productId]
        return r
      })
    }
  }, [cart])

  // ── Payment quick fill ──
  const handleQuickPay = useCallback(
    (type: 'full' | 'half' | 'none') => {
      // Pay against the discounted total, not the subtotal — "Full" on a
      // discounted bill previously left a phantom balance.
      if (type === 'full') setAmountPaid(String(grandTotal))
      else if (type === 'half') setAmountPaid(String(Math.ceil(grandTotal / 2)))
      else setAmountPaid('0')
    },
    [grandTotal],
  )

  // Keyboard: the same guarded layer as POS.
  useKeyboardShortcuts({
    onConfirm: () => {
      if (!supplier) { toast.error('Please select a supplier first'); return }
      if (cart.length === 0) { toast.error('Cart is empty'); return }
      setShowConfirm(true)
    },
    onFocusSearch: () => searchBarRef.current?.focus(),
    onFocusParty: () => {
      const trigger = partyPickerRef.current?.querySelector('button')
      trigger?.click()
    },
    onFocusQuantity: () => {
      const first = cart[0]
      if (!first) return
      const choices = getUnitChoices(first)
      const choice = choices.find((c) => c.id === first.unitId) ?? choices[0]
      toast.info(
        choice
          ? `Quantity is ${first.purchaseQuantity} ${choice.label}. Use the + and − buttons to change it.`
          : 'Add a product first.',
      )
    },
    onFocusPayment: () => {
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        setShowMobilePayment(true)
      } else {
        setShowConfirm(true)
      }
    },
  })

  // ── Reset ──
  const resetPurchase = useCallback(() => {
    setCart([])
    setAmountPaid('')
    setDiscount(0)
    setDiscountPercent('')
    setCostOverrides({})
    setExpandedItems(new Set())
    setCheckoutKey(null)
    clearCartState()
    setTimeout(() => searchBarRef.current?.focus(), 100)
  }, [])

  // ── Record Purchase ──
  const handleRecordPurchase = useCallback(() => {
    // A slow tablet double tap created two bills, doubling stock and the payable.
    if (saving) return
    if (!supplier) { toast.error('Please select a supplier'); return }
    if (cart.length === 0) { toast.error('Cart is empty'); return }

    const paid = resolveTendered(amountPaid, grandTotal)
    const tender = computeTenderSummary(paid, grandTotal)
    const key = checkoutKey ?? createCheckoutKey()

    if (!checkoutKey) setCheckoutKey(key)
    setSaving(true)

    router.post('/purchases', {
      checkout_idempotency_key: key,
      supplier_id: supplier.id,
      date,
      items: cart.map((c) => {
        const gross = (costOverrides[c.productId] ?? c.unitCost) * c.purchaseQuantity
        const lineDiscount = lineDiscounts[c.productId]
        return {
          product_id: c.productId,
          purchase_pack_name: c.purchasePackName,
          purchase_pack_qty: c.purchasePackQty,
          purchase_quantity: c.purchaseQuantity,
          unit_cost: costOverrides[c.productId] ?? c.unitCost,
          total_cost: computeDiscountedLineTotal(gross, lineDiscount),
          discount_pct: lineDiscount?.mode === 'pct' ? lineDiscount.value : null,
          discount_amount: lineDiscount?.mode === 'flat' ? lineDiscount.value : 0,
        }
      }),
      // Explicit tender, matching the drawer and the server's change handling.
      amount_tendered: paid,
      amount_paid: paid,
      payment_method: paymentMethod,
      payment_status: tender.outstanding <= 0 ? 'paid' : tender.applied > 0 ? 'partial' : 'unpaid',
      status: 'received',
      discount,
    }, {
      onSuccess: () => {
        // The redirect lands on the persisted bill, so the identifier is not
        // available here; the card below is kept for the no-redirect path only.
        setReceiptTotal(grandTotal)
        setReceiptCount(cart.length)
        setShowReceipt(true)
        setShowMobilePayment(false)
        setCart([])
        setAmountPaid('')
        setDiscount(0)
        setDiscountPercent('')
        setCostOverrides({})
        setExpandedItems(new Set())
        setCheckoutKey(null)
        setSaving(false)
        toast.success('Purchase recorded successfully')
        setTimeout(() => searchBarRef.current?.focus(), 100)
      },
      onError: (errs) => {
        const first = Object.values(errs)[0]
        toast.error(String(first || 'Failed to record purchase'))
        setSaving(false)
      },
      onFinish: () => setSaving(false),
    })
  }, [saving, supplier, cart, grandTotal, discount, paymentMethod, amountPaid, date, costOverrides, lineDiscounts, checkoutKey])

  // ── Selling-unit yield breakdown per item ──
  const getSellingUnitBreakdown = useCallback((item: PurchaseItem) => {
    const product = products.find((p: any) => p.id === item.productId)
    if (!product) return []
    return product.sellingUnits.map((su: any) => {
      const costPerUnit = calculateSellingUnitCost(product, su.id)
      const yieldQty = item.purchaseQuantity * (item.purchasePackQty / su.quantity)
      const revenue = yieldQty * su.salePrice
      const { profit, marginPercent } = calculateMargin(su.salePrice, costPerUnit)
      return { name: su.name, costPerUnit, yieldQty, revenue, profit, marginPercent, salePrice: su.salePrice }
    })
  }, [products])

  const desktopLines: TransactionLine[] = cart.map((item) => {
    const choices = getUnitChoices(item)
    const choice = choices.find((c) => c.id === item.unitId) ?? choices[0]
    const cost = effectiveCost(item)

    return {
      id: item.id,
      productId: item.productId,
      name: item.productName,
      detail: item.baseUnitName,
      units: choices.map((c) => ({ id: c.id, label: c.label })),
      unitId: item.unitId,
      quantity: item.purchaseQuantity,
      step: choice ? stepForChoice(choice) : 1,
      unitPrice: cost,
      total: computeDiscountedLineTotal(cost * item.purchaseQuantity, lineDiscounts[item.productId]),
      discount: lineDiscounts[item.productId] ?? NO_LINE_DISCOUNT,
    }
  })

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ── Header ── */}
      <div className="px-4 py-3 border-b border-border bg-card shrink-0 sm:px-5">
        {/* Wraps on narrow screens: the supplier control was clipped at 360px
            because this row could not break. */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="hidden items-center justify-center size-10 rounded-xl bg-amber-500/10 text-amber-600 sm:flex">
              <Store className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-foreground leading-tight">New Purchase</h1>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {new Date(date).toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Shortcut reference: Purchase Bill had no way to reveal them. */}
            <button
              onClick={() => setShowShortcuts(true)}
              title="Keyboard shortcuts"
              aria-label="Keyboard shortcuts"
              className="flex items-center justify-center size-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <Keyboard className="size-4" />
            </button>

            <div ref={partyPickerRef} className="w-56">
              <PartyPicker
                role="supplier"
                value={supplier}
                parties={suppliers}
                onChange={setSupplier}
                onCreated={(created) => {
                  setCreatedSupplierList((prev) =>
                    prev.some((s) => s.id === created.id) ? prev : [...prev, created],
                  )
                }}
                canCreate={canCreateContact}
                placeholder="Select supplier"
              />
            </div>
          </div>
        </div>

        {supplier && (
          <div className={cn('mt-1.5 text-[10px]', supplier.currentBalance > 0 ? 'text-amber-600 font-medium' : supplier.currentBalance < 0 ? 'text-emerald-600 font-medium' : 'text-muted-foreground')}>
            {supplier.currentBalance > 0
              ? `You owe: ${formatCurrency(supplier.currentBalance)}`
              : supplier.currentBalance < 0
                ? `Credit: ${formatCurrency(Math.abs(supplier.currentBalance))}`
                : 'Balance: Rs. 0'}
          </div>
        )}
      </div>

      {/* ── Search Bar ── */}
      <TransactionSearchBar
        ref={searchBarRef}
        search={search}
        onSearchChange={setSearch}
        showResults={showResults}
        onShowResultsChange={setShowResults}
        results={filteredProducts.map((p: any) => ({
          id: p.id, name: p.name, sku: p.sku,
          sellingUnits: [{ name: p.purchaseConfig?.name || 'Pack', salePrice: p.purchaseConfig?.cost }],
        }))}
        onAddProduct={addToCart as any}
        placeholder="Search product by name or SKU... (Enter to add)"
        onCreateProduct={canCreateProduct ? (query) => {
          setQuickProductName(query)
          setShowQuickProduct(true)
        } : undefined}
      />

      {/* ── Table (desktop) ── */}
      <div className="hidden sm:flex sm:flex-col sm:flex-1 sm:min-h-0">
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full" style={{tableLayout: 'fixed'}}>
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <Th className="w-8">#</Th>
                <Th className="w-[28%]">Product</Th>
                <Th className="w-24">Pack</Th>
                <Th className="w-20 text-center">Qty</Th>
                <Th className="w-24 text-right">Cost</Th>
                <Th className="w-16 text-right">Disc</Th>
                <Th className="w-24 text-right">Total</Th>
                <Th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {cart.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-sm text-muted-foreground">
                    <Store className="size-10 text-muted-foreground/20 mx-auto mb-3" />
                    <p className="font-medium text-foreground">No items yet</p>
                    <p className="text-xs mt-1">Search for a product above, press Enter to add</p>
                  </td>
                </tr>
              ) : (
                desktopLines.map((line, idx) => {
                  const item = cart.find((c) => c.id === line.id)!
                  const breakdown = getSellingUnitBreakdown(item)
                  const isExpanded = expandedItems.has(item.id)

                  return (
                    <>
                      <TransactionItemRow
                        key={line.id}
                        line={line}
                        index={idx}
                        onQuantityChange={(delta) => updateQuantity(item.id, delta)}
                        onQuantityInput={(value) => updateQuantity(item.id, value - item.purchaseQuantity)}
                        onUnitChange={(unitId) => handleChangeUnit(item.id, unitId)}
                        onPriceClick={() => startEditCost(item.id, item.productId, effectiveCost(item))}
                        onDiscountClick={() => setDiscountLineId(item.id)}
                        onRemove={() => removeItem(item.id)}
                        canEditPrice
                      />

                      {/* The selling-unit yield breakdown sits under the row so
                          the product name can carry it without a second table. */}
                      {breakdown.length > 0 && (
                        <tr className="border-b border-border bg-muted/20">
                          <td colSpan={8} className="px-3 py-1.5">
                            <button
                              onClick={() => toggleExpand(item.id)}
                              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                            >
                              {isExpanded ? <ChevronDownIcon className="size-3" /> : <ChevronRight className="size-3" />}
                              Sell as:
                            </button>
                            {isExpanded && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {breakdown.map((su: any) => (
                                  <div key={su.name} className="text-[10px] px-1.5 py-0.5 rounded bg-muted/50 inline-flex items-center gap-1">
                                    <span className="font-medium text-foreground">{su.name}</span>
                                    <span className="text-muted-foreground">@{formatCurrency(su.costPerUnit)} → {formatCurrency(su.salePrice)}</span>
                                    <span className={cn('font-medium', su.marginPercent > 0 ? 'text-emerald-600' : 'text-red-500')}>{su.marginPercent.toFixed(0)}%</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })
              )}
            </tbody>
          </table>

          {/* The inline cost editor sits under the table so the row layout does
              not shift while a cost is being typed. */}
          {editingCost && (
            <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-2">
              <span className="text-xs text-muted-foreground">
                Unit cost for {cart.find((c) => c.id === editingCost)?.productName}
              </span>
              <span className="text-xs text-muted-foreground">Rs.</span>
              <input
                ref={editInputRef}
                type="number"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={commitCost}
                onKeyDown={handleEditKeyDown}
                aria-label="Edit unit cost"
                className="w-24 h-8 px-2 rounded border border-primary bg-background text-sm font-semibold text-right outline-none tabular-nums"
                autoFocus
              />
            </div>
          )}
        </div>

        {/* ── Summary ── */}
        {cart.length > 0 && (
          <TransactionSummary
            subtotal={subtotal}
            discount={discount}
            discountPercent={discountPercent}
            discountMode={discountMode}
            grandTotal={grandTotal}
            onDiscountChange={setDiscount}
            onPercentChange={setDiscountPercent}
            onDiscountModeChange={setDiscountMode}
          />
        )}
      </div>

    </div> {/* end desktop hidden sm:block */}

      {/* ── Cart (mobile) ── */}
      {/* flex-1 + min-h-0 instead of calc(100vh - Npx); see SaleBill.tsx. The
          inline padding reserves the on-screen keyboard's height. */}
      <div
        className="flex-1 min-h-0 overflow-y-auto sm:hidden"
        style={{ paddingBottom: 'var(--kb-inset)' }}
      >
        <MobilePageContainer className="space-y-3">
          {/* An empty bill used to render a blank region with no guidance. */}
          {cart.length === 0 && (
            <MobileEmptyState
              icon={<Search />}
              title="No items yet"
              description="Search by name or SKU to add a product to the bill."
            />
          )}

          <MobileCartList
            items={cart.map((c) => {
              const choices = getUnitChoices(c)
              const gross = effectiveCost(c) * c.purchaseQuantity
              return {
                id: c.id,
                productId: c.productId,
                productName: c.productName,
                packName: c.purchasePackName,
                baseUnitName: c.baseUnitName,
                quantity: c.purchaseQuantity,
                unitCost: effectiveCost(c),
                totalCost: computeDiscountedLineTotal(gross, lineDiscounts[c.productId]),
                sellingUnits: choices.map((ch) => ({ id: ch.id, name: ch.label })),
                selectedUnitId: c.unitId,
                unitQty: c.purchasePackQty,
                discount: lineDiscounts[c.productId] ?? NO_LINE_DISCOUNT,
              }
            })}
            costLabel="Cost"
            getStep={(item: any) => {
              const choice = (item.sellingUnits ?? []).find((u: any) => u.id === item.selectedUnitId)
              return choice ? stepForChoice({ ...choice, factor: item.unitQty ?? 1, price: 0 }) : 1
            }}
            onUpdateQty={(id, delta) => updateQuantity(id, delta)}
            onRemove={(id) => removeItem(id)}
            onPriceChange={(productId, newPrice) => {
              setCostOverrides((prev: any) => ({ ...prev, [productId]: newPrice }))
            }}
            onDiscountChange={(id, discount) => {
              const item = cart.find((c) => c.productId === id || c.id === id)
              if (!item) return
              setLineDiscounts((prev) => {
                const r = { ...prev }
                if (isLineDiscounted(discount)) r[item.productId] = discount
                else delete r[item.productId]
                return r
              })
            }}
            onChangeUnit={(id, unitId) => {
              const item = cart.find((c) => c.productId === id || c.id === id)
              if (item) handleChangeUnit(item.id, unitId)
            }}
          />
        </MobilePageContainer>
      </div>

      {/* Checkout bar: shares MobileStickyActions with POS so it lifts above the
          keyboard and reserves its own height instead of a calc() guess. */}
      {cart.length > 0 && (
        <MobileStickyActions standalone hidden={showMobilePayment}>
          <MobileCartActions
            discount={discount}
            onDiscount={() => setDiscountSummaryOpen(true)}
            onClear={() => setShowClearConfirm(true)}
          />
          <div className="text-right shrink-0">
            <div className="text-[10px] text-muted-foreground leading-tight">Total</div>
            <div className="text-base font-bold tabular-nums leading-tight">{formatCurrency(grandTotal)}</div>
          </div>
          <Button
            size="touch"
            className="shrink-0"
            onClick={() => {
              if (!supplier) { toast.error('Please select a supplier first'); return }
              setShowMobilePayment(true)
            }}
          >
            Pay
            <ShortcutHint keys="F9" className="border-primary-foreground/30 bg-primary-foreground/20 text-primary-foreground" />
          </Button>
        </MobileStickyActions>
      )}

      {/* Cart discount, previously desktop-only in the summary. */}
      <MobileBottomSheet
        open={discountSummaryOpen}
        onOpenChange={setDiscountSummaryOpen}
        title="Bill discount"
        description={`Subtotal ${formatCurrency(subtotal)}`}
      >
        <div className="space-y-3">
          {/* Same control as the desktop summary: flat rupees and an arbitrary
              percentage, with the percentage no longer sharing a variable with
              the rupee amount. */}
          <DiscountInput
            variant="sheet"
            subtotal={subtotal}
            discount={discount}
            discountPercent={discountPercent}
            mode={discountMode}
            onModeChange={setDiscountMode}
            onDiscountChange={setDiscount}
            onPercentChange={setDiscountPercent}
          />

          <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm">
            <span className="text-muted-foreground">New total</span>
            <span className="font-semibold tabular-nums">{formatCurrency(grandTotal)}</span>
          </div>

          <Button size="touch" className="w-full" onClick={() => setDiscountSummaryOpen(false)}>
            Done
          </Button>
        </div>
      </MobileBottomSheet>

      {/* ── Payment Bar (desktop) ── */}
      <div className="hidden sm:block sm:shrink-0">
      <PaymentPanel
        paymentMethod={paymentMethod}
        onMethodChange={setPaymentMethod}
        amountPaid={amountPaid}
        onAmountChange={setAmountPaid}
        grandTotal={grandTotal}
        cartEmpty={cart.length === 0}
        onClear={() => cart.length > 0 ? setShowClearConfirm(true) : resetPurchase()}
        onRecord={() => {
          if (!supplier) { toast.error('Please select a supplier first'); return }
          if (cart.length === 0) { toast.error('Cart is empty'); return }
          setShowConfirm(true)
        }}
        onQuickPay={handleQuickPay}
        processing={saving}
        documentLabel="Purchase"
        holdLabel="Save Draft"
        recordLabel="Record Purchase"
        showHold={false}
      />

      {/* ── Confirm Purchase Dialog ── */}
      <ConfirmTransactionDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        itemCount={cart.length}
        items={cart.map((c) => ({
          name: c.productName,
          qty: c.purchaseQuantity,
          cost: effectiveCost(c),
          total: effectiveCost(c) * c.purchaseQuantity,
          unitName: c.purchasePackName,
        }))}
        subtotal={subtotal}
        discount={discount}
        grandTotal={grandTotal}
        amountPaid={amountPaid}
        partyName={supplier?.name ?? null}
        showParty={!!supplier}
        paymentMethod={paymentMethod}
        title="Confirm Purchase"
        actionLabel="Record Purchase"
        documentLabel="Purchase"
        partyLabel="Supplier"
        onConfirm={handleRecordPurchase}
        processing={saving}
      />

      {/* ── Clear Cart Dialog ── */}
      <ConfirmClearDialog
        open={showClearConfirm}
        onOpenChange={setShowClearConfirm}
        itemCount={cart.length}
        onConfirm={() => { resetPurchase(); toast.success('Cart cleared') }}
      />
      </div> {/* end hidden sm:block (PaymentPanel desktop) */}

      {/* ── Mobile Payment Drawer ── */}
      <MobilePaymentDrawer
        open={showMobilePayment}
        onClose={() => setShowMobilePayment(false)}
        onConfirm={handleRecordPurchase}
        grandTotal={grandTotal}
        amountPaid={amountPaid}
        onAmountChange={setAmountPaid}
        paymentMethod={paymentMethod}
        onMethodChange={setPaymentMethod}
        paymentMethods={[
          { value: 'cash', label: 'Cash' },
          { value: 'card', label: 'Card' },
          { value: 'transfer', label: 'Transfer' },
          { value: 'easypaisa', label: 'Easypaisa' },
          { value: 'jazzcash', label: 'JazzCash' },
        ]}
        partySelected={!!supplier}
        // Purchases always require a supplier (the request rule is
        // unconditional), so an unpaid bill is a normal payable rather than an
        // unlimited-credit decision. No separate credit permission applies.
        canCredit
        documentLabel="Purchase"
        processing={saving}
        parties={suppliers}
        onPartySelect={setSupplier}
        onPartyCreated={(created) => {
          setCreatedSupplierList((prev) =>
            prev.some((s) => s.id === created.id) ? prev : [...prev, created],
          )
        }}
        canCreateParty={canCreateContact}
        partyRole="supplier"
        partyLabel="Supplier"
        footer={
          <div className="flex gap-2">
            <button
              onClick={() => { setShowMobilePayment(false); resetPurchase() }}
              className="flex-1 h-11 rounded-xl border border-input text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Clear Cart
            </button>
          </div>
        }
      />

      {/* ── Success Dialog ── */}
      <Dialog open={showReceipt} onOpenChange={(v) => { if (!v) setShowReceipt(false) }}>
        <DialogContent className="sm:max-w-sm gap-0 p-0">
          <DialogHeader className="p-5 pb-0">
            <DialogTitle className="text-base">Purchase Recorded</DialogTitle>
          </DialogHeader>
          <div className="p-5 space-y-4">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 p-4 text-center">
              <CheckCircle2 className="size-10 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-foreground">Purchase recorded</p>
              <p className="text-sm text-muted-foreground mt-1">{receiptCount} item{receiptCount > 1 ? 's' : ''} · {formatCurrency(receiptTotal)}</p>
              {supplier && <p className="text-xs text-muted-foreground mt-0.5">{supplier.name}</p>}
            </div>
            <div className="flex gap-2">
              {/* The recorded bill's print surface — profile selection and the
                  browser's print dialog, not a print of this screen. */}
              <Button variant="outline" size="sm" className="flex-1 gap-1"
                      disabled={!receiptId}
                      onClick={() => router.visit(`/purchases/${receiptId}/print`)}>
                <Printer className="size-3.5" /> Print Bill
              </Button>
              <Button variant="outline" size="sm" className="flex-1 gap-1" disabled={!receiptId} onClick={() => { setShowReceipt(false); router.visit(`/purchases/${receiptId}`) }}>
                View <ArrowRight className="size-3.5" />
              </Button>
            </div>
            <Button className="w-full gap-1" onClick={() => { setShowReceipt(false); resetPurchase() }}>
              <Plus className="size-3.5" /> New Purchase
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Inline creation: neither the supplier nor the product may force the
          operator off a bill that is not persisted. */}
      <QuickProductSheet
        open={showQuickProduct}
        onOpenChange={setShowQuickProduct}
        unitLabel="Piece"
        priceLabel="Purchase cost"
        priceKind="purchase"
        initialName={quickProductName}
        onCreated={(created) => {
          const product = normalizePurchaseProduct(created)
          setCreatedProducts((prev) =>
            prev.some((p) => String(p.id) === String(product.id)) ? prev : [...prev, product],
          )
          addToCart(product as any)
          setSearch('')
          setShowResults(false)
        }}
      />

      {/* Per-line discount, shared with the mobile cart. */}
      {discountLineId !== null && (() => {
        const line = cart.find((c) => c.id === discountLineId)
        if (!line) return null
        return (
          <LineDiscountEditor
            open={discountLineId !== null}
            onOpenChange={(open) => { if (!open) setDiscountLineId(null) }}
            productName={line.productName}
            lineTotal={effectiveCost(line) * line.purchaseQuantity}
            discount={lineDiscounts[line.productId] ?? NO_LINE_DISCOUNT}
            onApply={(discount) => {
              setLineDiscounts((prev) => {
                const r = { ...prev }
                if (isLineDiscounted(discount)) r[line.productId] = discount
                else delete r[line.productId]
                return r
              })
            }}
          />
        )
      })()}

      {/* Shortcut reference, so the F-key shortcuts are discoverable. */}
      <ShortcutHelpDialog
        open={showShortcuts}
        onOpenChange={setShowShortcuts}
        documentLabel="purchase"
        extra={[PARTY_SHORTCUT, QUANTITY_SHORTCUT]}
      />
    </div>
  )
}

// ─── Table Cell Helpers ───

function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn('px-3 py-2.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider', className)}>{children}</th>
}
