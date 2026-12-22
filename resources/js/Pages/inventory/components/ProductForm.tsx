import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { router, usePage } from '@inertiajs/react'
import axios from 'axios'
import { toast } from 'sonner'
import { Save, ChevronDown, ChevronUp, Search, Plus, Settings2, Beaker } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { getUnit, getBaseUnitOptions, getDefaultUnitForCategory } from '@/lib/units'
import { resolveUnitDisplay, formatStock } from '@/lib/product-unit-display'
import { calculateMargin } from '@/lib/product-adapter'
import UnitRelationEditor from '@/components/unit/UnitRelationEditor'
import { useUnsavedChanges, UnsavedChangesConfirm } from '@/features/mobile'
import { useAuth } from '@/features/auth/AuthContext'
import { transformRelationships } from '@/lib/unit-relation-transformer'
import type { UnitRelation } from '@/lib/unit-relation-validator'
import type { SellingUnit } from '@/types'

interface ProductFormProps {
  mode: 'create' | 'edit'
  categories: any[]
  product?: Record<string, any> | null
  generatedSku?: string
  catalogMode?: boolean
  basePath?: string
}

// ── Helpers ──

const CATEGORY_PREFIX_MAP: Record<string, string> = {
  Medicine: 'MED', Groceries: 'GRO', Cosmetics: 'COS', Skincare: 'SKN',
  'Mobile Accessories': 'MOB', Electronics: 'ELE',
}

function getCategoryPrefix(category: string): string {
  return CATEGORY_PREFIX_MAP[category] || 'PRD'
}

function generateSku(category: string, sequence: number): string {
  return getCategoryPrefix(category) + '-' + String(sequence).padStart(3, '0')
}

// ── Main Component ──

export default function ProductForm({ mode, categories = [], product = null, generatedSku, catalogMode = false, basePath }: ProductFormProps) {
  const isEditing = mode === 'edit'
  const { canManageCatalog, can } = useAuth()
  const canCreateCategory = catalogMode ? canManageCatalog : can('products', 'edit')

  // ── Quick Entry state ──
  const [name, setName] = useState(product?.name || '')
  const [purchaseCost, setPurchaseCost] = useState(String(product?.default_purchase_cost ?? product?.last_purchase_cost ?? ''))
  const [sellingPrice, setSellingPrice] = useState(
    product?.selling_units?.find((unit: any) => unit.is_default)?.sale_price
      ?? product?.selling_units?.[0]?.sale_price
      ?? 0
  )
  const [baseUnitId, setBaseUnitId] = useState(product?.base_unit_id || 'piece')

  // ── Extended state (collapsed by default in Quick Entry mode) ──
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [unitOpen, setUnitOpen] = useState(
    () => isEditing && ((product?.packaging?.length ?? 0) > 0 || (product?.base_unit_id ?? 'piece') !== 'piece'),
  )
  const [category, setCategory] = useState('')
  const [barcode, setBarcode] = useState(product?.barcode || '')
  const [sku, setSku] = useState(product?.sku || generatedSku || '')
  const [openingStock, setOpeningStock] = useState(isEditing ? String(product?.stock_quantity ?? '') : '')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [lowStockThreshold, setLowStockThreshold] = useState<string>(
    product?.low_stock_threshold != null ? String(product.low_stock_threshold) : ''
  )
  const [allowNegativeStock, setAllowNegativeStock] = useState(product?.allow_negative_stock ?? true)
  const [description, setDescription] = useState(product?.description || '')
  const [addToCatalog, setAddToCatalog] = useState(true)
  const [localCategories, setLocalCategories] = useState<any[]>(categories)

  // ── Unit relationships ──
  const [relationships, setRelationships] = useState<UnitRelation[]>([])
  const [productUnits, setProductUnits] = useState<{ id: number; name: string }[]>([])
  const relationshipsInitialized = useRef(false)

  // ── Selling units ──
  const [sellingUnits, setSellingUnits] = useState<SellingUnit[]>(() => {
    if (product?.selling_units?.length) {
      return product.selling_units.map((su: any, i: number) => ({
        id: su.id || `su-${i}`,
        name: su.name || 'Unit',
        unitId: su.unit_id || su.unitId || product.base_unit_id || 'piece',
        quantity: su.quantity || 1,
        salePrice: su.sale_price ?? su.salePrice ?? 0,
        isDefault: su.is_default ?? su.isDefault ?? i === 0,
        productUnitId: su.product_unit_id ?? null,
        packagingId: su.packaging_id ?? null,
      }))
    }
    // Default: one Piece unit
    const unit = getUnit('piece')
    return [{
      id: 'default',
      name: unit?.name || 'Piece',
      unitId: 'piece',
      quantity: 1,
      salePrice: 0,
      isDefault: true,
      productUnitId: null,
      packagingId: null,
    }]
  })

  // ── Unit relationships state ──
  // (replaces packaging levels + derived units + inline conversion)

  // ── Session ──
  const [sessionCount, setSessionCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const barcodeInputRef = useRef<HTMLInputElement>(null)
  const purchaseCostInputRef = useRef<HTMLInputElement>(null)
  const sellingPriceInputRef = useRef<HTMLInputElement>(null)
  const skuInputRef = useRef<HTMLInputElement>(null)
  const [skuSequence, setSkuSequence] = useState<number>(() => (product?.sku ? 0 : (window as any).__inertia_props?.products?.length ?? 0) + 1)

  const clearFieldError = useCallback((...fields: string[]) => {
    setFieldErrors((previous) => {
      const matching = Object.keys(previous).filter((key) =>
        fields.some((field) => key === field || key.startsWith(`${field}.`)),
      )
      if (matching.length === 0) return previous
      const next = { ...previous }
      for (const key of matching) delete next[key]
      return next
    })
  }, [])

  const unitError = useMemo(
    () => Object.entries(fieldErrors).find(([key]) =>
      key === 'base_unit_id' || key.startsWith('selling_units') || key.startsWith('packaging'),
    )?.[1],
    [fieldErrors],
  )

  // Auto-focus on mount
  useEffect(() => {
    nameInputRef.current?.focus()
  }, [sessionCount])

  // Sync category from product on edit
  useEffect(() => {
    if (product && categories.length > 0) {
      const catId = product.category_id ?? product.category?.id
      const cat = categories.find((c: any) => c.id === catId || c.name === product.category?.name)
      if (cat) setCategory(cat.name)
    }
  }, [])

  useEffect(() => {
    axios.get('/inventory/product-units')
      .then((response) => setProductUnits(response.data?.data ?? []))
      .catch(() => setProductUnits([]))
  }, [])

  const unitIdsByName = useMemo(
    () => Object.fromEntries(productUnits.map((unit) => [unit.name.trim().toLowerCase(), unit.id])),
    [productUnits],
  )

  // Restore the packaging graph into the editor when editing an existing product.
  useEffect(() => {
    if (relationshipsInitialized.current || !isEditing || productUnits.length === 0 || !product?.packaging?.length) {
      return
    }

    const unitName = (id: number) =>
      productUnits.find((unit) => unit.id === id)?.name || ''

    const findPrice = (name: string) =>
      product?.selling_units?.find((unit: any) => unit.name === name)?.sale_price ?? null

    setRelationships(product.packaging
      .slice()
      .sort((a: any, b: any) => (a.level ?? 0) - (b.level ?? 0))
      .map((row: any, index: number) => {
        const containerName = unitName(row.container_unit_id)
        const containsName = unitName(row.contains_unit_id)
        return {
          _key: `saved-rel-${row.id ?? index}`,
          unitName: containerName,
          relatedUnitName: containsName,
          quantity: Number(row.quantity) || 1,
          salePrice: findPrice(containerName),
          purchaseCost: null,
          barcode: null,
        }
      }))
    relationshipsInitialized.current = true
  }, [isEditing, productUnits, product?.id])

  // Auto-generate SKU when category changes (only for create)
  useEffect(() => {
    if (!isEditing && category) {
      setSku(generateSku(category, skuSequence))
    }
  }, [category, skuSequence, isEditing])

  // When base unit changes: realign the default unit and drop any selling unit
  // that belonged to the previous unit system (e.g. "Piece" after switching to
  // kg). Count units never convert into weight, volume or length.
  useEffect(() => {
    const unit = getUnit(baseUnitId)
    if (!unit) return

    setSellingUnits((prev) => {
      const keep = prev.filter((su) => {
        if (su.isDefault || su.packagingId) return true

        const candidate = getUnit(su.unitId)
        if (!candidate) return false

        return candidate.measurementType === unit.measurementType
      })

      return keep.map((su) =>
        su.isDefault ? { ...su, name: unit.name, unitId: baseUnitId, quantity: 1 } : su
      )
    })
  }, [baseUnitId])

  // ── Cost per base unit ──
  const costPerBaseUnit = parseFloat(purchaseCost) || 0

  // ── Build payload ──

  const createCategory = useCallback(async (name: string) => {
    try {
      const response = await axios.post('/categories', { name })
      const created = response.data?.data
      if (!created) {
        toast.error('Could not create the category')
        return false
      }

      setLocalCategories((prev) => [...prev, created])
      setCategory(created.name)
      toast.success(`Category "${created.name}" created`)
      return true
    } catch (error: any) {
      const message = error?.response?.data?.message
        || error?.response?.data?.errors?.name?.[0]
        || 'Could not create the category'
      toast.error(String(message))
      return false
    }
  }, [])

  const buildPayload = useCallback(() => {
    const stockQty = parseFloat(openingStock) || 0
    const catId = localCategories.find((c: any) => c.name === category)?.id || null

    let packaging: any[] = []
    let sellingUnitsOut: any[] = []
    const unit = getUnit(baseUnitId)

    if (relationships.length > 0) {
      // Use the Relationship Transformer to generate packaging + selling_units
      const transformed = transformRelationships(
        unit?.name || baseUnitId || 'Unit',
        relationships,
        unitIdsByName,
      )
      packaging = transformed.packaging
      sellingUnitsOut = transformed.selling_units
    } else if (isEditing && sellingUnits.length > 0) {
      // Preserve existing custom selling units when no packaging graph exists.
      sellingUnitsOut = sellingUnits.map((su) => ({
        name: su.name,
        unit_id: su.unitId,
        quantity: su.quantity,
        sale_price: su.salePrice,
        is_default: su.isDefault,
        product_unit_id: su.productUnitId,
      }))
    } else {
      // Simple product — single selling unit
      sellingUnitsOut = [{
        name: unit?.name || 'Piece',
        quantity: 1,
        sale_price: sellingPrice,
        is_default: true,
        product_unit_id: unitIdsByName[(unit?.name || '').trim().toLowerCase()] ?? null,
      }]
    }

    const preservePackaging = isEditing
      && (product?.packaging?.length ?? 0) > 0
      && !relationshipsInitialized.current

    return {
      add_to_catalog: addToCatalog,
      name: name.trim(),
      sku: sku || (category ? generateSku(category, skuSequence) : `PRD-${String(skuSequence).padStart(3, '0')}`),
      category_id: catId,
      barcode: barcode || '',
      description: description || '',
      product_type: 'simple',
      base_unit_id: baseUnitId,
      ...(preservePackaging ? {} : {
        selling_units: sellingUnitsOut,
        packaging,
      }),
      low_stock_threshold: lowStockThreshold.trim() !== '' && Number.isFinite(Number(lowStockThreshold))
        ? Number(lowStockThreshold)
        : (isEditing ? (product?.low_stock_threshold ?? 0) : 0),
      ...(catalogMode ? {} : {
        stock_quantity: stockQty,
        default_purchase_cost: purchaseCost ? parseFloat(purchaseCost) : null,
        allow_negative_stock: allowNegativeStock,
        status: stockQty === 0 ? 'out-of-stock' : 'in-stock',
      }),
    }
  }, [
    name, sku, skuSequence, category, barcode, description, baseUnitId,
    relationships, sellingPrice, unitIdsByName, sellingUnits,
    openingStock, lowStockThreshold, purchaseCost, allowNegativeStock, catalogMode,
    isEditing, product, localCategories,
  ])

  // ── Unsaved changes ──
  // The submitted payload is the dirty definition: it covers every field the
  // server receives, so a new field cannot be forgotten. The baseline is
  // captured on mount and refreshed after a successful save (including
  // Save & Add Next, which resets the form in place).
  const payloadSnapshot = useMemo(() => JSON.stringify(buildPayload()), [buildPayload])
  const baselineRef = useRef<string | null>(null)
  const [baselineVersion, setBaselineVersion] = useState(0)

  useEffect(() => {
    baselineRef.current = payloadSnapshot
    // Only on mount and after an explicit baseline bump; ordinary edits must
    // not move the baseline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baselineVersion])

  const isDirty = baselineRef.current !== null && payloadSnapshot !== baselineRef.current
  const unsavedChanges = useUnsavedChanges({ isDirty })

  // ── Save handlers ──

  const validate = useCallback((): boolean => {
    if (!name.trim()) {
      toast.error('Product name is required')
      nameInputRef.current?.focus()
      return false
    }
    return true
  }, [name])

  const handleSave = useCallback((stay = false) => {
    if (!validate()) return

    setFieldErrors({})
    setSaving(true)
    const payload = buildPayload()
    const fullPayload: Record<string, any> = { ...payload, _stay: stay }
    if (product?.id) {
      fullPayload._product_id = product.id
    }

    const url = catalogMode
      ? (product?.id ? `${basePath || '/workspace/catalog/products'}/${product.id}` : (basePath || '/workspace/catalog/products'))
      : (product?.id ? `/inventory/product/${product.id}` : '/inventory')
    const method = product?.id ? 'put' as const : 'post' as const

    router[method](url, fullPayload, {
      onSuccess: () => {
        toast.success(`${name.trim()} ${isEditing ? 'updated' : 'saved'} ✓`)
        if (stay && !isEditing) {
          const nextSequence = skuSequence + 1
          setSkuSequence(nextSequence)
          setSessionCount((c) => c + 1)
          setName('')
          setBarcode('')
          setSku(category ? generateSku(category, nextSequence) : '')
          setPurchaseCost('')
          setSellingPrice(0)
          setOpeningStock('')
          setLowStockThreshold('')
          setDescription('')
          setAllowNegativeStock(true)
          setRelationships([])
          setSellingUnits([{
            id: 'default', name: getUnit(baseUnitId)?.name || 'Piece', unitId: baseUnitId,
            quantity: 1, salePrice: 0, isDefault: true, productUnitId: null, packagingId: null,
          }])
          setFieldErrors({})
          setTimeout(() => nameInputRef.current?.focus(), 0)
        }
        // The save succeeded: the current payload becomes the clean baseline.
        setBaselineVersion((version) => version + 1)
        setSaving(false)
      },
      onError: (errs) => {
        const nextErrors = errs as Record<string, string>
        setFieldErrors(nextErrors)
        const firstKey = Object.keys(nextErrors)[0]

        if (firstKey === 'base_unit_id' || firstKey?.startsWith('selling_units') || firstKey?.startsWith('packaging')) {
          setUnitOpen(true)
        }
        if (firstKey && ['low_stock_threshold', 'stock_quantity', 'description', 'allow_negative_stock', 'track_inventory', 'add_to_catalog'].includes(firstKey)) {
          setAdvancedOpen(true)
        }

        const focusTarget =
          firstKey === 'name' ? nameInputRef
            : firstKey === 'barcode' ? barcodeInputRef
              : firstKey === 'sku' ? skuInputRef
                : firstKey === 'default_purchase_cost' ? purchaseCostInputRef
                  : firstKey === 'base_unit_id' || firstKey?.startsWith('selling_units') || firstKey?.startsWith('packaging') ? sellingPriceInputRef
                    : null
        if (focusTarget) {
          requestAnimationFrame(() => focusTarget.current?.focus())
        }

        const msg = Object.values(nextErrors).join(', ') || 'Failed to save product'
        toast.error(msg)
        setSaving(false)
      },
    })
  }, [name, isEditing, baseUnitId, validate, buildPayload, product?.id, catalogMode, basePath, category, skuSequence])

  // ── Keyboard ──
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return

    const target = e.target instanceof HTMLElement ? e.target : null

    if (target?.closest('[data-no-quick-save]')) return

    if (target) {
      const tag = target.tagName.toLowerCase()

      if (tag === 'textarea' || tag === 'select' || tag === 'button' || target.isContentEditable) return

      if (tag === 'input') {
        const type = (target as HTMLInputElement).type
        if (['checkbox', 'radio', 'button', 'submit', 'reset', 'file'].includes(type)) return
      }
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSave(false)
      return
    }

    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault()
      if (isEditing) handleSave(false)
      else handleSave(true)
    }
  }, [handleSave, isEditing])

  // ── Render ──

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          {isEditing && product && (
            <p className="text-xs text-muted-foreground mb-0.5">
              Editing: {product.name} · SKU: {product.sku}
            </p>
          )}
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
            {isEditing ? (catalogMode ? 'Edit Template' : 'Edit Product') : (catalogMode ? 'Add Template' : 'Add Product')}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {!isEditing && (
            <Button size="sm" variant="outline" onClick={() => handleSave(true)} disabled={saving} className="gap-1.5 hidden sm:inline-flex">
              <Save className="size-3.5" /> Save &amp; Add Next
            </Button>
          )}
          <Button size="sm" onClick={() => handleSave(false)} disabled={saving} className="gap-1.5 shadow-sm">
            <Save className="size-3.5" /> {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save & View'}
          </Button>
        </div>
      </div>

      {/* ── Form ── */}
      <Card>
        <CardContent className="p-4 sm:p-6 space-y-5" onKeyDown={handleKeyDown}>
          {/* ════════════════════════════════════════════════ */}
          {/* QUICK ENTRY — always visible, 90% of use case */}
          {/* ════════════════════════════════════════════════ */}

          {/* Product Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Product Name <span className="text-red-500">*</span>
            </label>
            <input
              ref={nameInputRef}
              type="text"
              placeholder="e.g. Enter product name"
              value={name}
              onChange={(e) => { setName(e.target.value); clearFieldError('name') }}
              className="w-full h-12 px-4 rounded-lg border border-input bg-background text-base outline-none focus:border-ring focus:ring-1 focus:ring-ring/30 transition-shadow"
            />
            {fieldErrors.name && <p className="text-[11px] text-destructive">{fieldErrors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Barcode</label>
            <input ref={barcodeInputRef} type="text" placeholder="Scan or type barcode (optional)" value={barcode}
              onChange={(e) => { setBarcode(e.target.value); clearFieldError('barcode') }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  e.stopPropagation()
                  ;(purchaseCostInputRef.current ?? sellingPriceInputRef.current)?.focus()
                }
              }}
              autoComplete="off"
              className="w-full h-11 sm:h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30 font-mono" />
            {fieldErrors.barcode && <p className="text-[11px] text-destructive">{fieldErrors.barcode}</p>}
          </div>

          {/* Cost Price + Selling Price */}
          <div className={cn('grid grid-cols-1 gap-4', catalogMode ? 'sm:grid-cols-1' : 'sm:grid-cols-2')}>
            {!catalogMode && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-foreground">Purchase Price per Stock Unit (Rs.)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">Rs.</span>
                <input ref={purchaseCostInputRef} type="number" placeholder="0" value={purchaseCost}
                  onChange={(e) => { setPurchaseCost(e.target.value); clearFieldError('default_purchase_cost') }}
                  className="w-full h-11 sm:h-10 pl-10 pr-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30" min="0" step="0.01" />
              </div>
              {fieldErrors.default_purchase_cost && <p className="text-[11px] text-destructive">{fieldErrors.default_purchase_cost}</p>}
              <p className="text-[11px] text-muted-foreground">Stored per stock unit. Production may update this when the company enables production pricing.</p>
            </div>
            )}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-foreground">
                Selling Price (Rs.) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">Rs.</span>
                <input ref={sellingPriceInputRef} type="number" placeholder="0" value={sellingPrice}
                  onChange={(e) => {
                    setSellingPrice(parseFloat(e.target.value) || 0)
                    clearFieldError('selling_units')
                    setSellingUnits((prev) => prev.map((su, i) =>
                      i === 0 ? { ...su, salePrice: parseFloat(e.target.value) || 0 } : su
                    ))
                  }}
                  className="w-full h-11 sm:h-10 pl-10 pr-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30" min="0" step="0.01" />
              </div>
              {sellingPrice <= 0 && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">Set your selling price</p>
              )}
            </div>
          </div>

          {!catalogMode && !isEditing && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-foreground">
                Starting Quantity ({getUnit(baseUnitId)?.name || baseUnitId})
              </label>
              <input type="number" placeholder="0" value={openingStock}
                onChange={(e) => { setOpeningStock(e.target.value); clearFieldError('stock_quantity') }}
                className="w-full h-11 sm:h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30" min="0" />
              {fieldErrors.stock_quantity && <p className="text-[11px] text-destructive">{fieldErrors.stock_quantity}</p>}
            </div>
          )}

          <div className="space-y-1.5" data-no-quick-save>
            <label className="block text-xs font-medium text-foreground">Category</label>
            <CategorySelector
              categories={localCategories}
              value={category}
              onChange={(value) => { setCategory(value); clearFieldError('category_id') }}
              onCreate={canCreateCategory ? createCategory : undefined}
            />
            {fieldErrors.category_id && <p className="text-[11px] text-destructive">{fieldErrors.category_id}</p>}
          </div>

          <section data-no-quick-save>
            <button type="button" onClick={() => setUnitOpen(!unitOpen)} aria-expanded={unitOpen}
              className="w-full flex items-center justify-between py-1 group">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-foreground">Unit &amp; packaging</span>
                <span className="text-xs text-muted-foreground">
                  Currently: {getUnit(baseUnitId)?.name || baseUnitId}
                  {relationships.length > 0 ? ` · ${relationships.length} extra unit${relationships.length === 1 ? '' : 's'}` : ''}
                </span>
              </div>
              {unitOpen ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
            </button>
            {unitOpen && (
              <div className="mt-4 pt-4 border-t border-border">
                <UnitRelationEditor
                  defaultUnitId={baseUnitId}
                  onDefaultUnitChange={(unitId) => {
                    setBaseUnitId(unitId)
                    clearFieldError('base_unit_id', 'selling_units', 'packaging')
                  }}
                  relationships={relationships}
                  onRelationshipsChange={(next) => {
                    setRelationships(next)
                    clearFieldError('base_unit_id', 'selling_units', 'packaging')
                  }}
                />
              </div>
            )}
            {unitError && <p className="mt-2 text-[11px] text-destructive">{unitError}</p>}
          </section>

          <SectionDivider />

          {/* ════════════════════════════════════════════════ */}
          {/* MORE OPTIONS (collapsed) */}
          {/* ════════════════════════════════════════════════ */}
          <section>
            <button type="button" onClick={() => setAdvancedOpen(!advancedOpen)}
              className="w-full flex items-center justify-between py-1 group">
              <div className="flex items-center gap-2">
                <Settings2 className="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                <span className="text-sm font-medium text-foreground">More Options</span>
              </div>
              {advancedOpen ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
            </button>

            {advancedOpen && (
              <div className="mt-4 space-y-5 pt-4 border-t border-border">

                {/* ── SKU ── */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">SKU</label>
                  <input ref={skuInputRef} type="text" placeholder="Auto-generated" value={sku}
                    onChange={(e) => { setSku(e.target.value); clearFieldError('sku') }}
                    className="w-full h-11 sm:h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30 font-mono text-xs" />
                  {fieldErrors.sku && <p className="text-[11px] text-destructive">{fieldErrors.sku}</p>}
                </div>

                {/* ── Stock ── */}
                <div className={cn('grid grid-cols-1 gap-4', !catalogMode && isEditing ? 'sm:grid-cols-2' : 'sm:grid-cols-1')}>
                  {!catalogMode && isEditing && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-foreground">Current Stock</label>
                    <div className="w-full h-10 px-3 rounded-lg border border-input bg-muted text-sm leading-10">
                      {formatStock(product?.stock_quantity ?? 0, resolveUnitDisplay(baseUnitId))}
                    </div>
                  </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-foreground">Minimum Stock</label>
                    <input type="number" placeholder="10" value={lowStockThreshold}
                      onChange={(e) => { setLowStockThreshold(e.target.value); clearFieldError('low_stock_threshold') }}
                      className="w-full h-11 sm:h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30" min="0" />
                    {fieldErrors.low_stock_threshold && <p className="text-[11px] text-destructive">{fieldErrors.low_stock_threshold}</p>}
                  </div>
                </div>

                {/* ── Negative Stock ── */}
                {!catalogMode && (
                <>
                <SectionDivider />
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={allowNegativeStock}
                    onChange={(e) => setAllowNegativeStock(e.target.checked)}
                    className="size-4 rounded border-gray-300 accent-primary focus:ring-primary/30" />
                  <div>
                    <span className="text-sm font-medium text-foreground">Allow Negative Stock</span>
                    <p className="text-[11px] text-muted-foreground">Only applies when the company policy permits negative stock.</p>
                  </div>
                </label>
                </>
                )}

                {/* ── Description ── */}
                <SectionDivider />
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">Description</label>
                  <textarea placeholder="Optional product description..." value={description}
                    onChange={(e) => setDescription(e.target.value)} rows={2}
                    className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30 resize-none" />
                </div>

                {/* ── Shared catalogue ── */}
                {!catalogMode && !isEditing && canManageCatalog && (
                <>
                <SectionDivider />
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addToCatalog}
                    onChange={(e) => setAddToCatalog(e.target.checked)}
                    className="size-3.5 rounded border-input accent-primary"
                  />
                  <span className="text-xs text-muted-foreground">
                    Add this product to the shared catalogue
                  </span>
                </label>
                </>
                )}
              </div>
            )}
          </section>

          {/* ── Sticky Save Bar ── */}
          <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-card border-t border-border mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:justify-between z-10">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <kbd className="inline-flex items-center justify-center size-5 rounded bg-muted text-[10px] font-mono">↵</kbd>
              <span>{isEditing ? 'Save Changes' : 'Save & Add Next'}</span>
              {!isEditing && (
                <>
                  <span className="mx-1.5">·</span>
                  <kbd className="inline-flex items-center justify-center size-5 rounded bg-muted text-[10px] font-mono">⌘↵</kbd>
                  <span>Save & View</span>
                </>
              )}
            </div>
            <div className="flex items-stretch sm:items-center gap-2">
              {isEditing ? (
                <Button size="lg" onClick={() => handleSave(false)} disabled={saving} className="gap-1.5 shadow-sm flex-1 sm:flex-initial">
                  <Save className="size-4" /> Save Changes
                </Button>
              ) : (
                <>
                  <Button variant="outline" size="lg" onClick={() => handleSave(false)} disabled={saving} className="gap-1.5 flex-1 sm:flex-initial">
                    <Save className="size-4" /> Save &amp; View
                  </Button>
                  <Button size="lg" onClick={() => handleSave(true)} disabled={saving} className="gap-1.5 shadow-sm flex-1 sm:flex-initial">
                    <Save className="size-4" /> Save &amp; Add Next
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <UnsavedChangesConfirm changes={unsavedChanges} />
    </div>
  )
}

// ── Sub-components ──

function CategorySelector({ categories, value, onChange, onCreate }: { categories: any[]; value: string; onChange: (v: string) => void; onCreate?: (name: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const filtered = useMemo(() => !search ? categories : categories.filter((c: any) => c.name.toLowerCase().includes(search.toLowerCase())), [search, categories])
  const showCreate = !!onCreate && search.trim().length > 0 && !categories.some((c: any) => c.name.toLowerCase() === search.trim().toLowerCase())

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) && inputRef.current && !inputRef.current.contains(e.target as Node)) { setOpen(false) }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const createFromSearch = async () => {
    if (!onCreate || creating || !search.trim()) return
    setCreating(true)
    const created = await onCreate(search.trim())
    setCreating(false)
    if (created) { setOpen(false); setSearch('') }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false)
      setSearch('')
      return
    }

    if (e.key !== 'Enter') return

    e.preventDefault()
    e.stopPropagation()

    if (showCreate) {
      void createFromSearch()
      return
    }

    if (filtered.length > 0) {
      onChange(filtered[0].name)
      setOpen(false)
      setSearch('')
    }
  }

  return (
    <div className="relative">
      <input ref={inputRef} type="text" placeholder="Search category..." value={open ? search : value}
        onChange={e => { setSearch(e.target.value); if (!open) setOpen(true) }}
        onFocus={() => { setOpen(true); setSearch('') }}
        onKeyDown={handleKeyDown}
        className="w-full h-11 sm:h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring" />
      {open && (
        <div ref={panelRef} className="absolute z-50 mt-1 w-full bg-popover border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {filtered.map((c: any) => (
            <button key={c.id} type="button" onClick={() => { onChange(c.name); setOpen(false); setSearch('') }}
              className={cn('w-full min-h-11 sm:min-h-0 flex items-center justify-between px-3 py-2 text-sm hover:bg-muted transition-colors', value === c.name && 'bg-primary/5 text-primary')}>
              <span>{c.name}</span>
              <span className="text-[10px] text-muted-foreground">{c.productCount || 0}</span>
            </button>
          ))}
          {showCreate && (
            <button type="button"
              disabled={creating}
              onClick={createFromSearch}
              className="w-full min-h-11 sm:min-h-0 flex items-center gap-2 px-3 py-2 text-sm text-primary hover:bg-primary/5 border-t border-border disabled:opacity-50">
              <Plus className="size-3.5" /> {creating ? 'Creating...' : `Create "${search.trim()}"`}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

interface SellingUnitRowProps {
  unit: SellingUnit
  isDefault: boolean
  costPerBaseUnit: number
  baseUnitId: string
  onChange: (u: SellingUnit) => void
  onRemove?: () => void
  defaultSalePrice: number
}

function SellingUnitRow({ unit, isDefault, costPerBaseUnit, baseUnitId, onChange, onRemove, defaultSalePrice }: SellingUnitRowProps) {
  const baseName = getUnit(baseUnitId)?.name || baseUnitId || 'unit'
  const cost = costPerBaseUnit * (unit.quantity || 1)
  const margin = unit.salePrice > 0 ? calculateMargin(unit.salePrice, cost) : null

  return (
    <div className={cn('flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors min-h-[40px]', isDefault ? 'bg-primary/[0.04]' : 'bg-card hover:bg-muted/20')}>
      {/* Pack name */}
      <input type="text" value={unit.name} onChange={e => onChange({ ...unit, name: e.target.value })}
        className="w-20 h-8 px-2 rounded border border-input bg-background text-xs outline-none focus:border-ring shrink-0" placeholder="Name" />

      <span className="text-[11px] text-muted-foreground shrink-0">×</span>

      {/* Quantity */}
      <input type="number" value={unit.quantity || 1} onChange={e => onChange({ ...unit, quantity: parseFloat(e.target.value) || 1 })}
        className="w-16 h-8 px-2 rounded border border-input bg-background text-xs text-right outline-none focus:border-ring"
        min="0.001" step="any" />

      <span className="text-[11px] text-muted-foreground whitespace-nowrap truncate">{baseName}</span>

      {/* Price */}
      <div className="w-24 shrink-0 relative ml-auto">
        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">Rs.</span>
        <input type="number" value={unit.salePrice || ''}
          onChange={e => onChange({ ...unit, salePrice: parseFloat(e.target.value) || 0 })}
          className="w-full h-8 pl-7 pr-2 rounded border border-input bg-background text-xs tabular-nums outline-none focus:border-ring" min="0" step="0.01" />
      </div>

      <div className="flex-1 min-w-0 text-xs">
        {!costPerBaseUnit ? (
          <span className="text-muted-foreground/60">—</span>
        ) : !unit.salePrice ? (
          <span className="text-amber-600 tabular-nums">≈ Rs. {Math.round(cost * 1.3)}</span>
        ) : margin ? (
          <span className={cn('tabular-nums', margin.profit >= 0 ? 'text-emerald-600' : 'text-red-500')}>
            {Math.round(margin.marginPercent)}%
          </span>
        ) : null}
      </div>

      {onRemove && (
        <button type="button" onClick={onRemove} className="size-7 flex items-center justify-center rounded text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors shrink-0">
          <span className="text-lg leading-none">×</span>
        </button>
      )}
    </div>
  )
}

function DerivedUnitRow({
  unit,
  sellingUnit,
  onPriceChange,
}: {
  unit: { name: string; quantity: number; salePrice: number; product_unit_id: number }
  sellingUnit?: SellingUnit
  onPriceChange: (price: number) => void
}) {
  const currentPrice = sellingUnit?.salePrice ?? unit.salePrice ?? 0

  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/[0.03] text-sm">
      <span className="font-medium text-foreground text-xs min-w-[60px]">{unit.name}</span>
      <span className="text-[11px] text-muted-foreground">= {unit.quantity} base units</span>
      <div className="w-24 shrink-0 relative ml-auto">
        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">Rs.</span>
        <input type="number" value={currentPrice || ''}
          onChange={(e) => onPriceChange(parseFloat(e.target.value) || 0)}
          className="w-full h-8 pl-7 pr-2 rounded border border-input bg-background text-xs tabular-nums outline-none focus:border-ring" min="0" step="0.01"
          placeholder="Set price" />
      </div>
      <span className="text-[10px] text-muted-foreground shrink-0">(generated)</span>
    </div>
  )
}

function InlineUnitSelect({
  value,
  onChange,
  placeholder = 'unit',
  excludeId,
}: {
  value: string
  onChange: (id: string) => void
  placeholder?: string
  excludeId?: string
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const allOptions = getBaseUnitOptions().flatMap((g: any) => g.options.map((o: any) => ({ id: o.value, label: o.label })))
  const filtered = useMemo(() => {
    if (!search) return allOptions.filter(o => o.id !== value && o.id !== excludeId)
    return allOptions.filter(o => o.label.toLowerCase().includes(search.toLowerCase()) && o.id !== value && o.id !== excludeId)
  }, [search, allOptions, value, excludeId])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) && inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setOpen(false); setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="relative">
      <input ref={inputRef} type="text" value={open ? search : (allOptions.find(o => o.id === value)?.label || value)}
        placeholder={placeholder} onChange={e => { setSearch(e.target.value); if (!open) setOpen(true) }}
        onFocus={() => { setOpen(true); setSearch('') }}
        className="w-24 h-8 px-2 rounded border border-input bg-background text-xs outline-none focus:border-ring" />
      {open && (
        <div ref={panelRef} className="absolute z-50 mt-1 bg-popover border border-border rounded-lg shadow-lg max-h-40 overflow-y-auto w-36">
          {filtered.map((o) => (
            <button key={o.id} type="button" onClick={() => { onChange(o.id); setOpen(false); setSearch('') }}
              className={cn('w-full px-2.5 py-1.5 text-xs text-left hover:bg-muted transition-colors', o.id === value && 'bg-primary/5 text-primary')}>
              {o.label}
            </button>
          ))}
          {filtered.length === 0 && !search && (
            <div className="px-2.5 py-1.5 text-xs text-muted-foreground">Type to search</div>
          )}
        </div>
      )}
    </div>
  )
}

function SectionDivider() {
  return <div className="border-t border-border/60" />
}
