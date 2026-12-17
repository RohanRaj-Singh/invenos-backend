import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import {
  Plus,
  Trash2,
  Search,
  X,
  CheckCircle2,
  Pause,
  FileText,
  Minus,
  Percent,
  Keyboard,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MobileBottomSheet, MobileEmptyState, MobilePageContainer } from '@/features/mobile'
import { MobileCartActions } from '@/features/billing/MobileCartActions'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/format'
import {
  computeLineGrossTotal,
  computeSubtotal,
  computeGrandTotal,
} from '@/domain/transactions/cart-domain'
import {
  computeLineDiscountAmount,
  isLineDiscounted,
  NO_LINE_DISCOUNT,
  type LineDiscount,
} from '@/domain/transactions/line-discount'
import {
  computeTenderSummary,
  resolveTendered,
  type TenderOutcome,
} from '@/domain/transactions/payment-domain'
import { roundQuantity } from '@/domain/products/unit-quantity'
import {
  buildUnitChoices,
  stepForChoice,
  switchUnit,
  baseUnitName,
} from '@/domain/products/unit-selection'
import { getDefaultSellingUnit } from '@/lib/product-adapter'
import { useKeyboardShortcuts } from '@/features/transactions/keyboard/useKeyboardShortcuts'
import { ShortcutHint } from '@/features/transactions/keyboard/ShortcutHint'
import type { TransactionSearchBarHandle } from '@/features/transactions/search/SearchBar'
import { getUnit } from '@/lib/units'
import { router, usePage } from '@inertiajs/react'
import { MobileStickyActions } from '@/features/mobile'
import ReceiptDialog from '@/features/pos/components/ReceiptDialog'
import { createLatestRequest } from '@/features/pos/product-search'
import { toast } from 'sonner'
import { usePermission } from '@/features/auth/PermissionGuard'
import QuickProductSheet from '@/features/products/QuickProductSheet'
import UnitSelector from '@/features/products/UnitSelector'
import MobileCartList from '@/features/billing/MobileCartList'
import MobilePaymentDrawer from '@/features/billing/MobilePaymentDrawer'
import { TransactionSearchBar } from '@/features/transactions/search/SearchBar'
import { TransactionSummary } from '@/features/transactions/cart/CartSummary'
import { DiscountInput } from '@/features/transactions/cart/DiscountInput'
import ShortcutHelpDialog, { PARTY_SHORTCUT, QUANTITY_SHORTCUT } from '@/features/transactions/keyboard/ShortcutHelpDialog'
import { PaymentPanel } from '@/features/transactions/payment/PaymentPanel'
import { ConfirmTransactionDialog } from '@/features/transactions/dialogs/ConfirmDialog'
import { ConfirmClearDialog } from '@/features/transactions/dialogs/ClearConfirmDialog'
import { PartyPicker, type PartyOption } from '@/features/transactions/party/PartyPicker'
import { LineDiscountEditor } from '@/features/transactions/cart/LineDiscountEditor'
import { TransactionItemRow, type TransactionLine } from '@/features/transactions/cart/TransactionItemRow'
import type { Product, CartItem, PaymentMethod } from '@/types'

// ─── Cart persistence helpers (inline pos-utils replacement) ───
const CART_KEY = 'invenos-pos-cart'
const DISCOUNT_KEY = 'invenos-pos-discount'
const CUSTOMER_KEY = 'invenos-pos-customer'
const PRODUCTS_KEY = 'invenos-pos-products'
const HELD_KEY = 'invenos-pos-held'
const CHECKOUT_KEY = 'invenos-pos-checkout-key'

function createCheckoutKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

function saveCartState(
  cart: CartItem[],
  discount: number,
  customer: PartyOption | null,
  checkoutKey: string | null,
  products: any[],
) {
  try {
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart))
    sessionStorage.setItem(DISCOUNT_KEY, String(discount))
    sessionStorage.setItem(PRODUCTS_KEY, JSON.stringify(products))
    if (customer) sessionStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer))
    else sessionStorage.removeItem(CUSTOMER_KEY)
    if (checkoutKey) sessionStorage.setItem(CHECKOUT_KEY, checkoutKey)
    else sessionStorage.removeItem(CHECKOUT_KEY)
  } catch { /* quota exceeded */ }
}

function loadCartState() {
  try {
    const cartRaw = sessionStorage.getItem(CART_KEY)
    const discountRaw = sessionStorage.getItem(DISCOUNT_KEY)
    const customerRaw = sessionStorage.getItem(CUSTOMER_KEY)
    const productsRaw = sessionStorage.getItem(PRODUCTS_KEY)
    const checkoutKey = sessionStorage.getItem(CHECKOUT_KEY)
    if (!cartRaw) return null
    return {
      cart: JSON.parse(cartRaw) as CartItem[],
      discount: discountRaw ? parseFloat(discountRaw) : 0,
      customer: customerRaw ? (JSON.parse(customerRaw) as PartyOption) : null,
      products: productsRaw ? (JSON.parse(productsRaw) as any[]) : [],
      checkoutKey,
    }
  } catch { return null }
}

function clearCartState() {
  sessionStorage.removeItem(CART_KEY)
  sessionStorage.removeItem(DISCOUNT_KEY)
  sessionStorage.removeItem(CUSTOMER_KEY)
  sessionStorage.removeItem(PRODUCTS_KEY)
  sessionStorage.removeItem(CHECKOUT_KEY)
}

function getHeldSales() {
  try { return JSON.parse(sessionStorage.getItem(HELD_KEY) || '[]') } catch { return [] }
}

function holdSaleItem(sale: { id: string; customer: PartyOption | null; items: CartItem[]; discount: number; subtotal: number; grandTotal: number; heldAt: string }) {
  const held = getHeldSales()
  held.push(sale)
  try { sessionStorage.setItem(HELD_KEY, JSON.stringify(held)) } catch { /* skip */ }
}

// ─── Types ───

interface ReceiptData {
  invoiceNumber: string
  saleId: string
  items: CartItem[]
  subtotal: number
  discount: number
  grandTotal: number
  amountPaid: number
  change: number
  advance: number
  outstanding: number
  paymentStatus: 'paid' | 'partial' | 'unpaid'
  method: PaymentMethod
  customer: PartyOption
}

interface PersistedSale {
  id: number
  invoice_number: string
  subtotal: number
  discount: number
  grand_total: number
  amount_paid: number
  amount_tendered: number
  change_amount: number
  advance_amount: number
  outstanding_balance: number
  payment_status: 'paid' | 'partial' | 'unpaid'
  payment_method: PaymentMethod | null
  customer: { id: number | null; name: string | null; phone?: string | null; whatsapp?: string | null }
  items: {
    id: number
    product_id: number
    product_name: string
    selling_unit_id: number | null
    unit_name: string | null
    quantity: number
    unit_price: number
    discount_pct: number
    total: number
    category: string | null
  }[]
}

function receiptFromSale(sale: PersistedSale): ReceiptData {
  return {
    saleId: String(sale.id),
    invoiceNumber: sale.invoice_number,
    items: sale.items.map((item) => ({
      id: String(item.id),
      productId: String(item.product_id),
      name: item.product_name,
      sellingUnitId: item.selling_unit_id ? String(item.selling_unit_id) : undefined,
      packagingName: item.unit_name || '',
      packagingQuantity: item.quantity,
      baseUnitQuantity: 1,
      baseQuantity: item.quantity,
      unitPrice: item.unit_price,
      total: item.total,
      category: item.category || '',
    })),
    subtotal: sale.subtotal,
    discount: sale.discount,
    grandTotal: sale.grand_total,
    amountPaid: sale.amount_paid,
    change: sale.change_amount,
    advance: sale.advance_amount ?? 0,
    outstanding: sale.outstanding_balance,
    paymentStatus: sale.payment_status,
    method: (sale.payment_method || 'cash') as PaymentMethod,
    customer: {
      id: sale.customer.id ? String(sale.customer.id) : 'cust-0',
      name: sale.customer.name || 'Walk-in Customer',
      phone: sale.customer.phone || '',
      currentBalance: 0,
    },
  }
}

// ─── Component ───

export default function SaleBillPage() {
  const { props: inertiaProps } = usePage()
  const canOverridePrice = usePermission('products', 'edit')
  // Credit sales are a package of sales.create, not a separate capability.
  const canCreditSale = usePermission('sales', 'credit')
  const canCreateProduct = usePermission('products', 'create')
  const canCreateContact = usePermission('contacts', 'create')
  // Cart-level discount sheet (mobile); the desktop summary owns its own inputs.
  const [discountSummaryOpen, setDiscountSummaryOpen] = useState(false)
  const companySettings = (inertiaProps as any).companySettings || {}
  const posSettings = companySettings.pos || {}
  const initialPaymentMethod = (['cash', 'card', 'transfer', 'easypaisa', 'jazzcash'].includes(posSettings.default_payment_method)
    ? posSettings.default_payment_method
    : 'cash') as PaymentMethod
  const enableHoldSales = posSettings.enable_hold_sales !== false
  // Products touched in this session (search result or inline-created) live
  // here so the cart can still resolve units and stock after the search closes.
  const [productCache, setProductCache] = useState<Record<string, any>>({})
  const [createdCustomers, setCreatedCustomers] = useState<PartyOption[]>([])
  const [showQuickProduct, setShowQuickProduct] = useState(false)
  const [quickProductName, setQuickProductName] = useState('')
  const [showShortcuts, setShowShortcuts] = useState(false)
  // Normalize backend snake_case → camelCase for prototype compatibility.
  // Archived products can't be sold, so drop them here — this also keeps them out
  // of the barcode/`.find()` fast paths that bypass the fuzzy search filter.
  const normalizeProduct = useCallback((p: any) => ({
    ...p,
    id: p.id,
    sellingUnits: (p.selling_units || p.sellingUnits || []).map((u: any) => ({
      ...u,
      id: String(u.id),
      salePrice: u.sale_price ?? u.salePrice ?? 0,
      isDefault: u.is_default ?? u.isDefault ?? false,
      unitId: String(u.unit_id ?? u.unitId ?? ''),
      purchaseCost: u.purchase_cost ?? u.purchaseCost ?? null,
    })),
    stockQuantity: p.stock_quantity ?? p.stockQuantity ?? 0,
    lowStockThreshold: p.low_stock_threshold ?? p.lowStockThreshold ?? 10,
    baseUnitId: String(p.base_unit_id ?? p.baseUnitId ?? ''),
    purchaseConfig: p.purchase_units?.[0] ? {
      name: p.purchase_units[0].name || 'Pack',
      cost: p.purchase_units[0].cost || 0,
      quantity: p.purchase_units[0].quantity || 1,
    } : undefined,
  }), [])

  const posProducts = useMemo(
    () => Object.values(productCache),
    [productCache],
  )

  const posCustomers: PartyOption[] = useMemo(() => ([
    ...((inertiaProps as any).customers || []).map((customer: any) => ({
      id: String(customer.id),
      name: customer.name,
      phone: customer.phone || '',
      currentBalance: 0,
    })),
    ...createdCustomers,
  ]), [inertiaProps, createdCustomers])

  // A checkout re-renders this page with the persisted sale, so a fresh mount
  // must hydrate the receipt instead of relying on in-memory state.
  const persistedReceipt = (inertiaProps as any).receiptSale as PersistedSale | null

  // ── Core state ──
  const [cart, setCart] = useState<CartItem[]>([])
  const [customer, setCustomer] = useState<PartyOption | null>(null)
  const [discount, setDiscount] = useState(0)
  // The percentage as typed. It is NOT the rupee amount: the two used to share
  // one variable, which made a 10% discount read as "Rs. 10" on mobile.
  const [discountPercent, setDiscountPercent] = useState('')
  const [discountMode, setDiscountMode] = useState<'flat' | 'pct'>('flat')
  const [search, setSearch] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialPaymentMethod)
  const [amountPaid, setAmountPaid] = useState('')
  const [tenderOutcome, setTenderOutcome] = useState<TenderOutcome>('change')
  const [showReceipt, setShowReceipt] = useState(persistedReceipt !== null)
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(
    persistedReceipt ? receiptFromSale(persistedReceipt) : null,
  )
  const [showConfirm, setShowConfirm] = useState(false)
  const [showMobilePayment, setShowMobilePayment] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [checkoutKey, setCheckoutKey] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Low stock warning state
  const [showLowStockWarning, setShowLowStockWarning] = useState(false)
  const [lowStockItems, setLowStockItems] = useState<string>('')
  const [confirmingSale, setConfirmingSale] = useState(false)

  // Per-item overrides
  const [priceOverrides, setPriceOverrides] = useState<Record<string, number>>({})
  // Per-line discounts, keyed by product. A line is discounted by a percentage
  // or by a flat amount, never both.
  const [lineDiscounts, setLineDiscounts] = useState<Record<string, LineDiscount>>({})
  const [discountLineId, setDiscountLineId] = useState<string | null>(null)
  const [heldSales, setHeldSales] = useState<any[]>(() => getHeldSales())
  const [showHeldSales, setShowHeldSales] = useState(false)

  // Inline editing
  const [editingPrice, setEditingPrice] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const editInputRef = useRef<HTMLInputElement>(null)

  // Refs
  const restoredRef = useRef(false)
  const searchBarRef = useRef<TransactionSearchBarHandle>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const checkoutAttemptedRef = useRef(false)
  const checkoutSignatureRef = useRef('')
  const partyPickerRef = useRef<HTMLDivElement>(null)

  // ── Cart persistence ──
  useEffect(() => {
    if (restoredRef.current) return
    restoredRef.current = true

    // A checkout re-render carries the completed sale; the cart it came from is
    // already persisted server-side and must not be restored behind the receipt.
    if (persistedReceipt) {
      clearCartState()
      return
    }

    const saved = loadCartState()
    if (saved && saved.cart.length > 0) {
      setCart(saved.cart)
      setDiscount(saved.discount)
      if (saved.products?.length) {
        setProductCache(Object.fromEntries(saved.products.map((product: any) => [String(product.id), product])))
      }
      if (saved.customer) setCustomer(saved.customer)
      if (saved.checkoutKey) {
        setCheckoutKey(saved.checkoutKey)
        checkoutAttemptedRef.current = true
      }
    }
  }, [])

  useEffect(() => {
    // Persist the products behind the cart lines too: after a reload, unit
    // switching and the stock check must still resolve them without the
    // catalogue that used to be shipped with the page.
    saveCartState(
      cart,
      discount,
      customer,
      checkoutKey,
      cart.map((item) => productCache[String(item.productId)]).filter(Boolean),
    )
  }, [cart, discount, customer, checkoutKey, productCache])

  useEffect(() => {
    if (cart.length === 0) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [cart.length])

  // Focus edit input when editing
  useEffect(() => {
    if (editingPrice) {
      editInputRef.current?.focus()
    }
  }, [editingPrice])

  // ── Derived values ──
  const computedCart = useMemo(
    () =>
      cart.map((item) => {
        const price = priceOverrides[item.productId] ?? item.unitPrice
        const lineDiscount = lineDiscounts[item.productId] ?? NO_LINE_DISCOUNT
        const grossTotal = computeLineGrossTotal(item.packagingQuantity, price)
        const discountAmount = computeLineDiscountAmount(grossTotal, lineDiscount)
        return {
          ...item,
          unitPrice: price,
          discountPct: lineDiscount.mode === 'pct' ? lineDiscount.value : 0,
          discountAmount: lineDiscount.mode === 'flat' ? lineDiscount.value : 0,
          total: Math.max(0, grossTotal - discountAmount),
          grossTotal,
        } as CartItem & { grossTotal: number }
      }),
    [cart, priceOverrides, lineDiscounts],
  )

  const subtotal = useMemo(
    () => computeSubtotal(computedCart.map((i) => i.total)),
    [computedCart],
  )

  const checkoutIntentSignature = useMemo(() => JSON.stringify({
    items: computedCart.map((item) => ({
      productId: item.productId,
      sellingUnitId: item.sellingUnitId,
      packagingQuantity: item.packagingQuantity,
      baseUnitQuantity: item.baseUnitQuantity,
      unitPrice: item.unitPrice,
      total: item.total,
      discountPct: (item as any).discountPct || 0,
      discountAmount: (item as any).discountAmount || 0,
    })),
    discount,
    customerId: customer?.id ?? null,
    customerName: customer?.name ?? null,
    amountPaid,
    paymentMethod,
    tenderOutcome,
  }), [computedCart, discount, customer, amountPaid, paymentMethod, tenderOutcome])

  useEffect(() => {
    if (checkoutSignatureRef.current !== '' && checkoutSignatureRef.current !== checkoutIntentSignature) {
      if (checkoutAttemptedRef.current) {
        setCheckoutKey(null)
        checkoutAttemptedRef.current = false
      }
    }
    checkoutSignatureRef.current = checkoutIntentSignature
  }, [checkoutIntentSignature])

  const grandTotal = useMemo(
    () => computeGrandTotal(subtotal, discount),
    [subtotal, discount],
  )

  const sessionCount = useMemo(() => posProducts.length + 1, [posProducts])

  // ── Product search ──
  // ── Handlers ──

  const addToCart = useCallback((product: Product) => {
    const defaultSU = getDefaultSellingUnit(product)
    if (!defaultSU) return
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id)
      if (existing) {
        return prev.map((c) =>
          c.productId === product.id
            ? {
                ...c,
                packagingQuantity: c.packagingQuantity + 1,
                baseQuantity: (c.packagingQuantity + 1) * defaultSU.quantity,
                total: (c.packagingQuantity + 1) * c.unitPrice,
              }
            : c,
        )
      }
      return [
        ...prev,
        {
          id: `ci-${Date.now()}`,
          productId: product.id,
          name: product.name,
          sellingUnitId: defaultSU.id,
          packagingName: defaultSU.name,
          packagingQuantity: 1,
          baseUnitQuantity: defaultSU.quantity,
          baseQuantity: defaultSU.quantity,
          unitPrice: defaultSU.salePrice,
          total: defaultSU.salePrice,
          category: product.category,
        },
      ]
    })
    setSearch('')
    setShowResults(false)
    searchBarRef.current?.focus()
  }, [])

  const addProductToCart = useCallback((product: any) => {
    const normalized = normalizeProduct(product)
    setProductCache((prev) => ({ ...prev, [String(normalized.id)]: normalized }))
    addToCart(normalized)
  }, [normalizeProduct, addToCart])

  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const searchGate = useMemo(() => createLatestRequest(), [])

  /**
   * Bounded server search. The gate aborts the previous request and marks a
   * response stale as soon as a newer one begins, even if the browser still
   * delivers the aborted response.
   */
  const runProductSearch = useCallback(async (query: string) => {
    const request = searchGate.begin()

    try {
      const response = await fetch(`/sales/pos/products?q=${encodeURIComponent(query)}&limit=8`, {
        headers: { Accept: 'application/json' },
        signal: request.signal,
      })
      if (!response.ok) return { latest: request.isLatest(), results: [] as any[] }
      const body = await response.json()
      return { latest: request.isLatest(), results: (body.products ?? []) as any[] }
    } catch {
      return { latest: request.isLatest(), results: [] as any[] }
    }
  }, [searchGate])

  useEffect(() => {
    const query = search.trim()

    if (!query) {
      searchGate.cancel()
      setSearchResults([])
      setSearchLoading(false)
      return
    }

    let cancelled = false
    setSearchLoading(true)
    const timer = window.setTimeout(async () => {
      const { latest, results } = await runProductSearch(query)
      if (cancelled || !latest) return
      setSearchResults(results)
      setSearchLoading(false)
    }, 150)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [search, runProductSearch, searchGate])

  useEffect(() => () => searchGate.cancel(), [searchGate])

  const submitProductSearch = useCallback(async (query: string) => {
    setSearchLoading(true)
    const { latest, results } = await runProductSearch(query)
    if (!latest) return

    setSearchResults(results)
    setSearchLoading(false)

    const normalized = query.trim().toLowerCase()
    const exact = results.find((product: any) =>
      String(product.barcode ?? '').toLowerCase() === normalized
      || String(product.sku ?? '').toLowerCase() === normalized,
    )
    const chosen = exact ?? results[0]
    if (chosen) addProductToCart(chosen)
  }, [runProductSearch, addProductToCart])

  const updateQuantity = useCallback((productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.productId !== productId) return c
          // Round: a fractional step accumulates float noise, and the drifted
          // quantity is what is posted to the server as the stock movement.
          // 1.1 + 0.1 must be 1.2, not 1.2000000000000002.
          const n = roundQuantity(c.packagingQuantity + delta)
          if (n <= 0) return null
          return {
            ...c,
            packagingQuantity: n,
            baseQuantity: n * c.baseUnitQuantity,
            total: n * c.unitPrice,
          }
        })
        .filter(Boolean) as CartItem[],
    )
  }, [])

  /**
   * The unit options for a line, built the same way for every screen.
   *
   * The selling units are the real choices; the base unit and the
   * measurement options (grams, kilograms) are added when they add
   * something the selling units do not already cover.
   */
  const getUnitChoices = useCallback(
    (productId: string) => {
      const product = posProducts.find((p: any) => String(p.id) === String(productId))
      if (!product) return []

      const sellingUnits = (product.sellingUnits ?? []).map((su: any) => ({
        id: String(su.id),
        label: su.name,
        factor: Number(su.quantity) > 0 ? Number(su.quantity) : 1,
        price: Number(su.salePrice) || 0,
      }))

      const baseId = String(product.baseUnitId || 'piece')

      // Measurement options are priced from the default selling unit — the
      // same unit the server uses — so the client and server agree on the
      // price and the sale is not rejected as a changed price.
      const defaultSU = getDefaultSellingUnit(product as any)

      return buildUnitChoices({
        primary: sellingUnits,
        baseUnitId: baseId,
        baseUnitName: baseUnitName(baseId),
        defaultUnit: defaultSU
          ? { price: Number(defaultSU.salePrice) || 0, quantity: Number(defaultSU.quantity) || 1 }
          : undefined,
      })
    },
    [posProducts],
  )

  /**
   * Switch a line to a different unit, keeping the amount of product
   * constant.
   *
   * 2 packs of 10 kg must become 20 000 grams, not 2 grams. The conversion
   * factor is what one unit holds, so it is used for the arithmetic and the
   * price is recomputed for the new unit.
   */
  const handleChangeUnit = useCallback(
    (productId: string, unitId: string) => {
      const choices = getUnitChoices(productId)
      const choice = choices.find((c) => c.id === unitId)
      if (!choice) return

      setCart((prev) =>
        prev.map((c) => {
          if (c.productId !== productId) return c

          const next = switchUnit(
            {
              quantity: c.packagingQuantity,
              factor: c.baseUnitQuantity,
              price: c.unitPrice,
            },
            choice,
          )

          return {
            ...c,
            sellingUnitId: next.unitId,
            packagingName: next.label,
            baseUnitQuantity: next.factor,
            packagingQuantity: next.quantity,
            baseQuantity: next.quantity * next.factor,
            unitPrice: next.price,
            total: next.quantity * next.price,
          }
        }),
      )

      // A price that was overridden for the old unit no longer applies.
      setPriceOverrides((prev) => {
        const r = { ...prev }
        delete r[productId]
        return r
      })
    },
    [getUnitChoices],
  )

  const handleRemoveItem = useCallback(
    (productId: string) => {
      const item = cart.find((c) => c.productId === productId)
      setCart((prev) => prev.filter((c) => c.productId !== productId))
      setPriceOverrides((prev) => {
        const r = { ...prev }
        delete r[productId]
        return r
      })
      setLineDiscounts((prev) => {
        const r = { ...prev }
        delete r[productId]
        return r
      })
      if (item) {
        toast(`${item.name} removed`, {
          action: {
            label: 'Undo',
            onClick: () =>
              setCart((prev) => {
                // Restore item in its original position
                const idx = cart.findIndex((c) => c.productId === productId)
                const copy = [...prev]
                if (idx >= 0 && idx <= copy.length) {
                  copy.splice(idx, 0, item)
                } else {
                  copy.push(item)
                }
                return copy
              }),
          },
          duration: 4000,
        })
      }
    },
    [cart],
  )

  // ── Inline price editing ──
  const startEditPrice = useCallback(
    (productId: string, currentPrice: number) => {
      setEditingPrice(productId)
      setEditValue(String(priceOverrides[productId] ?? currentPrice))
    },
    [priceOverrides],
  )

  const commitPrice = useCallback(() => {
    if (editingPrice) {
      const val = parseFloat(editValue)
      if (!isNaN(val) && val > 0) {
        setPriceOverrides((prev) => ({ ...prev, [editingPrice]: val }))
      }
    }
    setEditingPrice(null)
    setEditValue('')
  }, [editingPrice, editValue])

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') commitPrice()
    if (e.key === 'Escape') {
      setEditingPrice(null)
      setEditValue('')
    }
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchResults.length > 0) {
      e.preventDefault()
      addToCart(searchResults[0])
    }
    if (e.key === 'Escape') {
      setSearch('')
      setShowResults(false)
    }
  }

  // ── Payment quick fill ──
  const handleQuickPay = useCallback(
    (type: 'full' | 'half' | 'none') => {
      if (type === 'full') setAmountPaid(String(grandTotal))
      else if (type === 'half')
        setAmountPaid(String(Math.ceil(grandTotal / 2)))
      else setAmountPaid('0')
    },
    [grandTotal],
  )

  // ── Reset ──
  const resetSale = useCallback(() => {
    setCart([])
    setDiscount(0)
    setDiscountPercent('')
    setCustomer(null)
    setPriceOverrides({})
    setLineDiscounts({})
    setAmountPaid('')
    setTenderOutcome('change')
    setCheckoutKey(null)
    setShowMobilePayment(false)
    checkoutAttemptedRef.current = false
    clearCartState()
    setTimeout(() => searchBarRef.current?.focus(), 100)
  }, [])

  // ── Hold sale ──
  const handleHoldSale = useCallback(() => {
    if (cart.length === 0) return
    holdSaleItem({
      id: `held-${Date.now()}`,
      customer,
      items: [...cart],
      discount,
      subtotal,
      grandTotal,
      heldAt: new Date().toLocaleString(),
    })
    resetSale()
    setHeldSales(getHeldSales())
    toast.success('Sale held — you can resume it from POS')
  }, [cart, customer, discount, subtotal, grandTotal, resetSale])

  const persistHeldSales = useCallback((list: any[]) => {
    setHeldSales(list)
    try { sessionStorage.setItem(HELD_KEY, JSON.stringify(list)) } catch { /* quota exceeded */ }
  }, [])

  const handleResumeHeld = useCallback((id: string) => {
    const held = heldSales.find((h) => h.id === id)
    if (!held) return
    setCart(held.items || [])
    setCustomer(held.customer ?? null)
    setDiscount(Number(held.discount) || 0)
    persistHeldSales(heldSales.filter((h) => h.id !== id))
    setShowHeldSales(false)
    toast.success('Held sale resumed')
  }, [heldSales, persistHeldSales])

  const handleDiscardHeld = useCallback((id: string) => {
    persistHeldSales(heldSales.filter((h) => h.id !== id))
  }, [heldSales, persistHeldSales])

  // ── Record Sale ──
  const handleRecordSale = useCallback(() => {
    if (cart.length === 0) return

    // Pre-submit stock check: find any items with insufficient stock
    const lowStock = cart.filter((item) => {
      const product = posProducts.find((p: any) => String(p.id) === String(item.productId))
      if (product?.track_inventory === false) return false
      const baseQty = item.packagingQuantity * item.baseUnitQuantity
      const stock = product?.stockQuantity ?? 0
      return stock < baseQty
    })

    if (lowStock.length > 0) {
      const msg = lowStock.map((item) => {
        const product = posProducts.find((p: any) => String(p.id) === String(item.productId))
        return `${item.name}: ${item.packagingQuantity} ${item.packagingName} requested, ${product?.stockQuantity ?? 0} in stock`
      }).join('\n')
      setLowStockItems(msg)
      setShowLowStockWarning(true)
      return
    }

    doSubmitSale(false)
  }, [cart, posProducts, doSubmitSale])

  function doSubmitSale(bypassStockCheck: boolean): void {
    if (submitting) return
    if (discount > subtotal) {
      toast.error('Discount cannot be greater than the subtotal.')
      return
    }

    const today = new Date().toISOString().split('T')[0]
    // An empty field means "exactly the bill", the same thing the drawer, the
    // confirm dialog and the amount placeholder all show.
    const paid = resolveTendered(amountPaid, grandTotal)
    const tender = computeTenderSummary(paid, grandTotal, tenderOutcome)

    // The server rejects a fully unpaid sale without the permission. Blocking it
    // here keeps the operator from filling in a whole bill and losing it at the
    // last request.
    if (grandTotal > 0 && tender.applied <= 0 && !canCreditSale) {
      toast.error('You are not allowed to record a fully credit sale.')
      return
    }

    if (tender.outstanding > 0 && !customer) {
      toast.error('Select a customer before leaving a balance.')
      return
    }

    // An advance is held against a customer, so there must be one.
    if (tender.advance > 0 && !customer) {
      toast.error('Select a customer to hold the excess as an advance.')
      return
    }

    const paymentStatus = tender.outstanding <= 0 ? 'paid' : tender.applied > 0 ? 'partial' : 'unpaid'
    const key = checkoutKey ?? createCheckoutKey()

    if (!checkoutKey) setCheckoutKey(key)
    checkoutAttemptedRef.current = true
    setSubmitting(true)

    router.post('/sales', {
      checkout_idempotency_key: key,
      items: computedCart.map((i: any) => ({
        product_id: i.productId,
        quantity: i.packagingQuantity,
        packaging_quantity: i.packagingQuantity,
        packaging_name: i.packagingName,
        selling_unit_id: i.sellingUnitId && !String(i.sellingUnitId).startsWith('__custom_')
          ? Number(i.sellingUnitId)
          : null,
        custom_unit_id: String(i.sellingUnitId || '').startsWith('__custom_') ? String(i.sellingUnitId) : null,
        base_unit_quantity: i.baseUnitQuantity,
        unit_price: i.unitPrice,
        total: i.total,
        discount_pct: i.discountPct || 0,
        discount_amount: i.discountAmount || 0,
        manual_price_override: priceOverrides[i.productId] !== undefined,
      })),
      customer_id: customer ? Number(customer.id) : null,
      discount,
      // Explicit tender: the server applies min(tendered, total) and returns the
      // change, so an overpayment is never recorded as revenue.
      amount_tendered: paid,
      amount_paid: paid,
      // The operator's choice about the excess: change, or held on account.
      excess_as_advance: tenderOutcome === 'advance',
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      source: 'pos',
      date: today,
      bypass_stock_check: bypassStockCheck,
      with_sale: true,
    }, {
      onSuccess: (page: any) => {
        const sale = page?.props?.receiptSale as PersistedSale | null
        if (sale) {
          setReceiptData(receiptFromSale(sale))
          setShowReceipt(true)
          resetSale()
          return
        }

        toast.error('Sale saved, but the receipt could not be loaded.')
        resetSale()
      },
      onError: (errs: any) => {
        const first = Object.values(errs)[0]
        toast.error(String(first || 'Sale failed'))
      },
      onFinish: () => setSubmitting(false),
    })
  }

  const handleNewSale = useCallback(() => {
    setShowReceipt(false)
    setReceiptData(null)
    resetSale()
  }, [resetSale])

  // ── Keyboard: one guarded layer (see useKeyboardShortcuts). The old inline
  // listener fired while typing in the amount field and over open dialogs.
  useKeyboardShortcuts({
    onConfirm: () => { if (cart.length > 0) setShowConfirm(true) },
    onFocusSearch: () => searchBarRef.current?.focus(),
    onFocusParty: () => {
      const trigger = partyPickerRef.current?.querySelector('button')
      trigger?.click()
    },
    onFocusQuantity: () => {
      const first = cart[0]
      if (!first) return
      const choices = getUnitChoices(first.productId)
      const choice = choices.find((c) => c.id === first.sellingUnitId) ?? choices[0]
      toast.info(
        choice
          ? `Quantity is ${first.packagingQuantity} ${choice.label}. Use the + and − buttons to change it.`
          : 'Add a product first.',
      )
    },
    onFocusPayment: () => {
      // On a phone the payment lives in the drawer; on a desktop it is the
      // bar at the bottom. Both are opened by the same key.
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        setShowMobilePayment(true)
      } else {
        setShowConfirm(true)
      }
    },
  })

  // ── Render ──

  const desktopLines: TransactionLine[] = computedCart.map((item) => {
    const product = posProducts.find((p: any) => String(p.id) === String(item.productId))
    const choices = getUnitChoices(item.productId)
    const choice = choices.find((c) => c.id === item.sellingUnitId) ?? choices[0]

    return {
      id: item.id,
      productId: item.productId,
      name: item.name,
      detail: product?.sku,
      units: choices.map((c) => ({ id: c.id, label: c.label })),
      unitId: item.sellingUnitId || '',
      quantity: item.packagingQuantity,
      step: choice ? stepForChoice(choice) : 1,
      unitPrice: item.unitPrice,
      total: item.total,
      discount: lineDiscounts[item.productId] ?? NO_LINE_DISCOUNT,
    }
  })

  const discountLine = discountLineId
    ? computedCart.find((c) => c.id === discountLineId) ?? null
    : null

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ── Header ── */}
      <div className="px-4 py-3 border-b border-border bg-card shrink-0 sm:px-5">
        {/* Wraps on narrow screens: the customer control was clipped at 360px
            because this row could not break. */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden items-center justify-center size-10 rounded-xl bg-primary/10 text-primary sm:flex">
              <FileText className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-foreground leading-tight">
                  Create Sale
                </h1>
                {cart.length > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                    {cart.length} item{cart.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {new Date().toLocaleDateString('en-PK', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}{' '}
                ·{' '}
                {new Date().toLocaleTimeString('en-PK', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Session #{sessionCount}
            </span>
            {/* Shortcut reference: the shortcuts existed but nothing revealed them. */}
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
                role="customer"
                value={customer}
                parties={posCustomers}
                onChange={setCustomer}
                onCreated={(created) => {
                  // Keep the list in sync without refetching the page, so the
                  // customer can be re-selected for the next sale.
                  setCreatedCustomers((prev) =>
                    prev.some((c) => c.id === created.id) ? prev : [...prev, created],
                  )
                }}
                canCreate={canCreateContact}
                placeholder="Walk-in customer"
                allowWalkIn
                walkInLabel="Walk-in Customer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Search Bar ── */}
      <TransactionSearchBar
        ref={searchBarRef}
        search={search}
        onSearchChange={setSearch}
        showResults={showResults}
        onShowResultsChange={setShowResults}
        results={searchResults}
        loading={searchLoading}
        onAddProduct={(product) => addProductToCart(product)}
        onSubmit={submitProductSearch}
        placeholder="Search product by name, SKU, or barcode... (Enter to add)"
        onCreateProduct={canCreateProduct ? (query) => {
          // Create without leaving the sale: the cart is untouched.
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
                <Th className="w-[32%]">Product</Th>
                <Th className="w-28">Unit</Th>
                <Th className="w-24 text-center">Qty</Th>
                <Th className="w-24 text-right">Price</Th>
                <Th className="w-20 text-right">Disc%</Th>
                <Th className="w-28 text-right">Total</Th>
                <Th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {cart.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="text-center py-16 text-sm text-muted-foreground"
                  >
                    <FileText className="size-10 text-muted-foreground/20 mx-auto mb-3" />
                    <p className="font-medium text-foreground">No items yet</p>
                    <p className="text-xs mt-1">
                      Search for a product above to add it to the bill
                    </p>
                  </td>
                </tr>
              ) : (
                desktopLines.map((line, idx) => {
                  const isEditingPrice = editingPrice === line.productId

                  return (
                    <TransactionItemRow
                      key={line.id}
                      line={line}
                      index={idx}
                      onQuantityChange={(delta) => updateQuantity(line.productId, delta)}
                      onQuantityInput={(value) => {
                        const item = cart.find((c) => c.productId === line.productId)
                        if (!item) return
                        updateQuantity(line.productId, value - item.packagingQuantity)
                      }}
                      onUnitChange={(unitId) => handleChangeUnit(line.productId, unitId)}
                      onPriceClick={canOverridePrice ? () => startEditPrice(line.productId, line.unitPrice) : undefined}
                      onDiscountClick={() => setDiscountLineId(line.id)}
                      onRemove={() => handleRemoveItem(line.productId)}
                      canEditPrice={canOverridePrice}
                    />
                  )
                })
              )}
            </tbody>
          </table>

          {/* The inline price editor sits under the table so the row layout
              does not shift while a price is being typed. */}
          {editingPrice && (
            <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-2">
              <span className="text-xs text-muted-foreground">Price for {cart.find((c) => c.productId === editingPrice)?.name}</span>
              <span className="text-xs text-muted-foreground">Rs.</span>
              <input
                ref={editInputRef}
                type="number"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={commitPrice}
                onKeyDown={handleEditKeyDown}
                aria-label="Edit unit price"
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
      {/* flex-1 + min-h-0 instead of a calc(100vh - Npx) guess: the shell is
          already sized to the visible viewport, so this pane simply fills the
          space left between the header/search above and the payment bar below.
          A fixed pixel height broke as soon as the browser toolbar moved or the
          keyboard opened. The inline padding reserves the on-screen keyboard's
          height too, otherwise the fixed bar would cover the bottom of the list. */}
      <div
        className="flex-1 min-h-0 overflow-y-auto sm:hidden"
        style={{ paddingBottom: 'var(--kb-inset)' }}
      >
        {/* An empty cart used to render a blank region with no guidance. */}
        {cart.length === 0 && (
          <MobileEmptyState
            icon={<Search />}
            title="No items yet"
            description="Search by name, SKU or barcode to add a product."
          />
        )}
        <MobilePageContainer className="space-y-3">
          <MobileCartList
            items={cart.map((c: any) => {
              const choices = getUnitChoices(c.productId)
              const choice = choices.find((ch) => ch.id === c.sellingUnitId) ?? choices[0]
              return {
                id: c.id || c.productId,
                productId: c.productId,
                productName: c.name,
                packName: c.packagingName,
                quantity: c.packagingQuantity,
                unitCost: c.unitPrice,
                totalCost: c.total,
                sellingUnits: choices.map((ch) => ({ id: ch.id, name: ch.label })),
                selectedUnitId: c.sellingUnitId,
                unitQty: c.baseUnitQuantity,
                discount: lineDiscounts[c.productId] ?? NO_LINE_DISCOUNT,
              }
            })}
            costLabel="Price"
            getStep={(item: any) => {
              const choice = (item.sellingUnits ?? []).find((u: any) => u.id === item.selectedUnitId)
              return choice ? stepForChoice({ ...choice, factor: item.unitQty ?? 1, price: 0 }) : 1
            }}
            onUpdateQty={(id, delta) => {
              const item = cart.find((c) => (c.id || c.productId) === id)
              if (item) updateQuantity(item.productId, delta)
            }}
            onRemove={(id) => {
              setCart((prev: any) => prev.filter((c: any) => (c.id || c.productId) !== id))
            }}
            onChangeUnit={(id, unitId) => handleChangeUnit(id, unitId)}
            onPriceChange={canOverridePrice ? (productId, newPrice) => {
              setPriceOverrides((prev) => ({ ...prev, [productId]: newPrice }))
              setCart((prev: any) => prev.map((c: any) =>
                c.productId === productId
                  ? { ...c, unitPrice: newPrice, total: (c.packagingQuantity || 1) * newPrice }
                  : c
              ))
            } : undefined}
            onDiscountChange={(id, discount) => {
              const item = cart.find((c) => (c.id || c.productId) === id)
              if (!item) return
              setLineDiscounts((prev) => {
                const r = { ...prev }
                if (isLineDiscounted(discount)) r[item.productId] = discount
                else delete r[item.productId]
                return r
              })
            }}
          />
        </MobilePageContainer>
      </div>

      {/* Checkout: replaces the hand-rolled flex footer. MobileStickyActions
          renders a fixed bar plus a flow spacer, so in this flex column the
          spacer reserves the bar's height and the list above ends exactly where
          the bar begins. The bar also lifts above the on-screen keyboard via
          --kb-inset, which the previous inline padding did for only part of the
          surface. POS hides BottomNav, hence standalone. */}
      {cart.length > 0 && (
        <MobileStickyActions standalone hidden={showMobilePayment}>
          {/* Cart-level actions that previously existed only in the desktop
              summary/panel: discount, hold and clear. */}
          <MobileCartActions
            discount={discount}
            onDiscount={() => setDiscountSummaryOpen(true)}
            onHold={enableHoldSales ? handleHoldSale : undefined}
            onHeld={() => setShowHeldSales(true)}
            heldCount={heldSales.length}
            onClear={() => setShowClearConfirm(true)}
          />
          <div className="text-right shrink-0">
            <div className="text-[10px] text-muted-foreground leading-tight">Total</div>
            <div className="text-base font-bold tabular-nums leading-tight">{formatCurrency(grandTotal)}</div>
          </div>
          <Button
            size="touch"
            className="shrink-0"
            // No customer gate here: whether one is needed depends on the
            // amount, which is entered on the payment step. The drawer asks
            // for a customer only when a balance actually remains.
            onClick={() => setShowMobilePayment(true)}
          >
            Pay
            <ShortcutHint keys="F9" className="border-primary-foreground/30 bg-primary-foreground/20 text-primary-foreground" />
          </Button>
        </MobileStickyActions>
      )}

      {/* Mobile cart discount. The desktop summary handles this inline; on a
          phone it needs its own surface so the cart stays visible. */}
      <MobileBottomSheet
        open={discountSummaryOpen}
        onOpenChange={setDiscountSummaryOpen}
        title="Cart discount"
        description={`Subtotal ${formatCurrency(subtotal)}`}
      >
        <div className="space-y-3">
          {/* One control, same as the desktop summary: flat rupees and an
              arbitrary percentage, with the percentage no longer sharing a
              variable with the rupee amount. */}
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
        onHold={handleHoldSale}
        onHeld={() => setShowHeldSales(true)}
        heldCount={heldSales.length}
        onClear={() => cart.length > 0 ? setShowClearConfirm(true) : resetSale()}
        onRecord={() => setShowConfirm(true)}
        onQuickPay={handleQuickPay}
        canCredit={canCreditSale}
        documentLabel="Sale"
        showHold={enableHoldSales}
        processing={submitting}
        tenderOutcome={tenderOutcome}
        onTenderOutcomeChange={setTenderOutcome}
        canHoldAdvance={!!customer}
      />
      </div> {/* end hidden sm:block */}

      {/* ── Receipt Dialog ── */}
      <ReceiptDialog
        open={showReceipt}
        saleData={receiptData}
        onClose={() => setShowReceipt(false)}
        onNewSale={handleNewSale}
      />

      {/* ── Confirm Sale Dialog ── */}
      <ConfirmTransactionDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        itemCount={cart.length}
        items={computedCart.map((c) => ({
          name: c.name,
          qty: c.packagingQuantity,
          cost: c.unitPrice,
          total: c.total,
          unitName: c.packagingName,
        }))}
        subtotal={subtotal}
        discount={discount}
        grandTotal={grandTotal}
        amountPaid={amountPaid}
        partyName={customer?.name ?? null}
        showParty={!!customer}
        paymentMethod={paymentMethod}
        documentLabel="Sale"
        partyLabel="Customer"
        tenderOutcome={tenderOutcome}
        onConfirm={handleRecordSale}
        processing={submitting}
      />

      {/* ── Clear Cart Dialog ── */}
      <ConfirmClearDialog
        open={showClearConfirm}
        onOpenChange={setShowClearConfirm}
        itemCount={cart.length}
        onConfirm={() => {
          resetSale()
          toast.success('Cart cleared')
        }}
      />

      {/* ── Low Stock Warning Dialog ── */}
      <Dialog open={showLowStockWarning} onOpenChange={setShowLowStockWarning}>
        <DialogContent className="sm:max-w-md gap-0 p-0">
          <DialogHeader className="p-5 pb-0">
            <DialogTitle className="text-base">⚠️ Insufficient Stock</DialogTitle>
          </DialogHeader>
          <div className="p-5 space-y-4">
            <p className="text-sm text-muted-foreground">The following items have insufficient stock:</p>
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3">
              <pre className="text-xs whitespace-pre-wrap font-sans text-amber-800 dark:text-amber-300">{lowStockItems}</pre>
            </div>
            <p className="text-xs text-muted-foreground">Stock will go negative for these items. Do you want to proceed?</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowLowStockWarning(false)} className="flex-1">Cancel</Button>
              <Button onClick={() => { setShowLowStockWarning(false); doSubmitSale(true) }} className="flex-1 gap-1.5">
                Proceed with Sale
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Held Sales Dialog ── */}
      <Dialog open={showHeldSales} onOpenChange={setShowHeldSales}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Held sales</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {heldSales.length === 0 ? (
              <p className="text-sm text-muted-foreground">No held sales.</p>
            ) : (
              heldSales.map((held: any) => (
                <div key={held.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{held.customer?.name ?? 'Walk-in Customer'}</p>
                    <p className="text-xs text-muted-foreground">
                      {held.items?.length ?? 0} items · {formatCurrency(held.grandTotal)} · {held.heldAt}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button size="sm" onClick={() => handleResumeHeld(held.id)}>Resume</Button>
                    <Button size="sm" variant="outline" onClick={() => handleDiscardHeld(held.id)}>Discard</Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Mobile Payment Drawer ── */}
      <MobilePaymentDrawer
        open={showMobilePayment}
        onClose={() => setShowMobilePayment(false)}
        onConfirm={handleRecordSale}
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
        partySelected={!!customer}
        canCredit={canCreditSale}
        documentLabel="Sale"
        processing={submitting}
        tenderOutcome={tenderOutcome}
        onTenderOutcomeChange={setTenderOutcome}
        canHoldAdvance={!!customer}
        // Offered inside the drawer only when a balance remains, so the
        // customer is asked at the point it becomes necessary.
        parties={posCustomers}
        onPartySelect={setCustomer}
        onPartyCreated={(created) => {
          setCreatedCustomers((prev) =>
            prev.some((c) => c.id === created.id) ? prev : [...prev, created],
          )
        }}
        canCreateParty={canCreateContact}
        partyRole="customer"
        partyLabel="Customer"
      />

      {/* Inline product creation, opened from an empty search result. */}
      <QuickProductSheet
        open={showQuickProduct}
        onOpenChange={setShowQuickProduct}
        unitLabel="Piece"
        priceLabel="Selling price"
        priceKind="sale"
        initialName={quickProductName}
        onCreated={(created) => {
          addProductToCart(created)
          setSearch('')
          setShowResults(false)
        }}
      />

      {/* Per-line discount, shared with the mobile cart. */}
      {discountLine && (
        <LineDiscountEditor
          open={discountLineId !== null}
          onOpenChange={(open) => { if (!open) setDiscountLineId(null) }}
          productName={discountLine.name}
          lineTotal={discountLine.grossTotal}
          discount={lineDiscounts[discountLine.productId] ?? NO_LINE_DISCOUNT}
          onApply={(discount) => {
            setLineDiscounts((prev) => {
              const r = { ...prev }
              if (isLineDiscounted(discount)) r[discountLine.productId] = discount
              else delete r[discountLine.productId]
              return r
            })
          }}
        />
      )}

      {/* Shortcut reference, so the F-key shortcuts are discoverable. */}
      <ShortcutHelpDialog
        open={showShortcuts}
        onOpenChange={setShowShortcuts}
        documentLabel="sale"
        extra={[PARTY_SHORTCUT, QUANTITY_SHORTCUT]}
      />
    </div>
  )
}

// ─── Table Cell Helpers ───

function Th({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <th
      className={cn(
        'px-3 py-2.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider',
        className,
      )}
    >
      {children}
    </th>
  )
}
