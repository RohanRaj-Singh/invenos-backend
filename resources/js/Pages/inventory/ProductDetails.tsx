import type { StockStatus } from '@/types'
import { usePermission } from '@/features/auth/PermissionGuard'
import { useAuth } from '@/features/auth/AuthContext'
import { router, usePage } from '@inertiajs/react'
import { toast } from 'sonner'
import { useState } from 'react'
import {
  ArrowLeft,
  Package,
  BarChart3,
  ShoppingCart,
  PackagePlus,
  ClipboardList,
  Plus,
  RotateCcw,
  Trash2,
  Archive,
  ArchiveRestore,
  AlertTriangle,
  Factory,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import StockBadge from './components/StockBadge'
import ArchivedBadge from './components/ArchivedBadge'
import CompletionBadge, { computeCompletionStatus } from './components/CompletionBadge'
import InventoryTimeline from './components/InventoryTimeline'
import AdjustStockDialog from './components/AdjustStockDialog'
import { formatCurrency, formatDate } from '@/lib/format'
import { formatStock } from '@/lib/product-unit-display'
import { cn } from '@/lib/utils'
import { useLifecycleAction } from '@/features/shared/use-lifecycle-action'

interface BackendProduct {
  id: number
  name: string
  sku: string
  barcode: string | null
  category: { id: number; name: string } | null
  description: string | null
  base_unit_id: string | null
  stock_quantity: number
  low_stock_threshold: number
  status: string
  product_type: string
  track_inventory: boolean
  last_purchase_cost: number | null
  default_purchase_cost: number | null
  selling_units: any[]
  archived_at?: string | null
  archive_reason?: string | null
  created_at: string
}

interface ProductionEntry {
  id: number
  entry_number: string
  production_date: string
  quantity: number
  entered_quantity?: number | null
  entered_unit_name?: string | null
  total_cost: number
  unit_cost: number
  status: string
  created_by?: string | null
}

interface ProductionData {
  can_view: boolean
  can_create: boolean
  summary: {
    total_entries: number
    total_quantity: number
    last_production_date?: string | null
    latest_unit_cost?: number | null
    stock_unit_name?: string
  }
  entries: ProductionEntry[]
}

export default function ProductDetailsPage() {
  const { props, url } = usePage()
  const { product, movements, purchases, sales } = props as unknown as { product: BackendProduct | null; movements?: any[]; purchases?: any[]; sales?: any[] }
  const production = ((props as any).production ?? { can_view: false, can_create: false, summary: {}, entries: [] }) as ProductionData
  const catalogMode = (props as any).catalogMode === true
  const catalogBasePath = (props as any).basePath || '/workspace/catalog/products'
  const id = url.split('/').pop() || ''
  const detailBasePath = catalogMode ? catalogBasePath : '/inventory/product'
  const { canManageCatalog } = useAuth()
  const canEditProducts = usePermission('products', 'edit')
  const canViewCost = usePermission('products', 'viewCost')
  const canViewPurchases = usePermission('purchases', 'view')
  const canViewSales = usePermission('sales', 'view')
  const canManageProducts = catalogMode ? canManageCatalog : canEditProducts
  const canAdjustStock = !catalogMode && usePermission('inventory', 'adjustStock')
  const [activeSection, setActiveSection] = useState('overview')
  const [showAdjust, setShowAdjust] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showArchiveDialog, setShowArchiveDialog] = useState(false)
  const [showUnarchiveDialog, setShowUnarchiveDialog] = useState(false)
  const [actionReason, setActionReason] = useState('')
  const { run, processing } = useLifecycleAction()

  const lifecycle = ((props as any)?.lifecycle ?? { can_delete: true, delete_blocker: null }) as {
    can_delete: boolean
    delete_blocker: { sales: number; purchases: number } | null
    can_archive?: boolean
    can_unarchive?: boolean
  }
  const canDelete = lifecycle.can_delete !== false
  const blocker = lifecycle.delete_blocker
  const isArchived = !!product?.archived_at
  const canArchive = lifecycle.can_archive !== false
  const canUnarchive = lifecycle.can_unarchive === true
  const canManageProductLifecycle = canManageProducts
  const canDeleteProduct = canManageProducts

  const usageParts: string[] = []
  if (blocker?.sales) usageParts.push(`${blocker.sales} sale${blocker.sales === 1 ? '' : 's'}`)
  if (blocker?.purchases) usageParts.push(`${blocker.purchases} purchase${blocker.purchases === 1 ? '' : 's'}`)
  const usageText = usageParts.join(' and ')

  const costPrice = product ? (product.default_purchase_cost ?? product.last_purchase_cost ?? 0) : 0
  const unitName = (product as any).base_unit_name || product?.base_unit_id || 'Unit'
  const sellingPrice = product && product.selling_units?.length > 0
    ? Math.min(...product.selling_units.map((u: any) => u.sale_price || 0))
    : 0

  // Normalize movements from backend snake_case to frontend camelCase
  const normalizedMovements = (movements || []).map((m: any) => ({
    id: String(m.id),
    productId: m.product_id,
    type: m.type,
    quantity: m.quantity,
    unit: m.unit || unitName,
    packagingName: m.packaging_name,
    packagingQuantity: m.packaging_quantity,
    date: m.date,
    reference: m.reference || '',
    notes: m.notes,
    user: m.user || '',
    runningBalance: m.running_balance ?? 0,
  }))

  if (!product) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
        <div className="flex flex-col items-center justify-center py-24 text-sm text-muted-foreground">
          <Package className="size-12 text-muted-foreground/30 mb-4" />
          <h2 className="text-lg font-semibold text-foreground mb-1">Product not found</h2>
          <p className="mb-4">The product you're looking for doesn't exist.</p>
          <Button variant="outline" onClick={() => router.visit(catalogMode ? catalogBasePath : '/inventory')}>Back to {catalogMode ? 'Catalog' : 'Inventory'}</Button>
        </div>
      </div>
    )
  }

  const completionStatus = computeCompletionStatus(product as any)

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5">
      {/* Back + Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Button variant="ghost" size="sm" onClick={() => router.visit(catalogMode ? catalogBasePath : '/inventory')} className="gap-1.5 mb-1 -ml-2">
            <ArrowLeft className="size-3.5" />
            {catalogMode ? 'Back to Catalog' : 'Back to Inventory'}
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Package className="size-5 text-primary" />
            <h1 className="text-xl font-semibold tracking-tight">{product.name}</h1>
            {!catalogMode && <StockBadge status={product.status as StockStatus} />}
            <CompletionBadge product={product as any} size="sm" detailBasePath={detailBasePath} />
            {isArchived && <ArchivedBadge />}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            SKU: <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{product.sku}</code>
            {product.barcode && (
              <> · Barcode: <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{product.barcode}</code></>
            )}
          </p>
        </div>

        {/* Actions — only the ones that apply to this product's current state. */}
        <div className="flex flex-wrap items-center gap-2">
          {!catalogMode && production.can_create && (
            <Button variant="outline" size="sm" onClick={() => router.visit(`/warehouse/production/create?product_id=${product.id}`)} className="gap-1.5">
              <Factory className="size-3.5" />
              Record production
            </Button>
          )}
          {canAdjustStock && (
            <Button variant="outline" size="sm" onClick={() => setShowAdjust(true)} className="gap-1.5">
              <Plus className="size-3.5" />
              Adjust Stock
            </Button>
          )}
          {canManageProducts && (
            <Button variant="outline" size="sm" onClick={() => router.visit(`${detailBasePath}/${product.id}/edit`)} className="gap-1.5">
              <PackagePlus className="size-3.5" />
              Edit
            </Button>
          )}
          {canManageProductLifecycle && canArchive && (
            <Button variant="outline" size="sm" onClick={() => { setActionReason(''); setShowArchiveDialog(true) }} className="gap-1.5 text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/20 border-amber-200 dark:border-amber-800">
              <Archive className="size-3.5" /> Archive
            </Button>
          )}
          {canManageProductLifecycle && canUnarchive && (
            <Button size="sm" onClick={() => { setActionReason(''); setShowUnarchiveDialog(true) }} className="gap-1.5">
              <ArchiveRestore className="size-3.5" /> Unarchive
            </Button>
          )}
          {canDeleteProduct && (
            <Button
              variant="outline"
              size="sm"
              disabled={!canDelete}
              title={canDelete ? undefined : `Used in ${usageText || 'existing transactions'} — archive it instead`}
              onClick={() => { setActionReason(''); setShowDeleteDialog(true) }}
              className="gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200 dark:border-red-800 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            >
              <Trash2 className="size-3.5" /> Delete
            </Button>
          )}
        </div>
      </div>

      {/* Archived banner */}
      {isArchived && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 p-3.5">
          <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-medium text-amber-700 dark:text-amber-400">
              Archived{product.archived_at ? ` on ${formatDate(product.archived_at)}` : ''} — hidden from new transactions.
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-300 mt-0.5">
              {product.archive_reason ? `Reason: ${product.archive_reason}. ` : ''}
              It is excluded from sales, purchases, reports and stock value. Unarchive to make it available again.
            </p>
          </div>
        </div>
      )}

      {/* Section tabs */}
      <div className="flex items-center gap-0.5 border-b border-border overflow-x-auto">
        {(catalogMode ? [{ id: 'overview', label: 'Overview', icon: Package }] : [
          { id: 'overview', label: 'Overview', icon: Package },
          { id: 'transactions', label: 'Stock Movements', icon: BarChart3 },
          ...(canViewPurchases ? [{ id: 'purchases', label: 'Purchase History', icon: ShoppingCart }] : []),
          ...(canViewSales ? [{ id: 'sales', label: 'Sales History', icon: ClipboardList }] : []),
          ...(production.can_view ? [{ id: 'production', label: 'Production', icon: Factory }] : []),
        ]).map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors shrink-0',
                activeSection === tab.id
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="size-3.5" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Overview tab */}
      {activeSection === 'overview' && (
        <div className={cn('grid grid-cols-1 gap-5', catalogMode ? 'md:grid-cols-2' : 'md:grid-cols-3')}>
          {/* Basic info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Category</span>
                <span className="font-medium">{product.category?.name || '—'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Product Type</span>
                <span className="font-medium capitalize">{product.product_type || 'Simple'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Track Inventory</span>
                <span className="font-medium">{product.track_inventory ? 'Yes' : 'No'}</span>
              </div>
              {!catalogMode && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status</span>
                  <StockBadge status={product.status as StockStatus} />
                </div>
              )}
              <div className="text-sm pt-2 border-t border-border">
                <span className="text-muted-foreground block mb-1">Description</span>
                <span className="font-medium">{product.description || 'No description'}</span>
              </div>
            </CardContent>
          </Card>

          {/* Stock info */}
          {!catalogMode && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Stock</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Current Stock</span>
                <span className={cn(
                  'font-bold text-lg',
                  product.stock_quantity === 0 ? 'text-red-500' :
                  product.status === 'low-stock' ? 'text-amber-500' : 'text-emerald-600'
                )}>
                  {formatStock(product.stock_quantity, unitName)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Low Stock Threshold</span>
                <span className="font-medium">{product.low_stock_threshold}</span>
              </div>
              {canViewCost && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Stock Value</span>
                  <span className="font-semibold">{formatCurrency(product.stock_quantity * (costPrice || 0))}</span>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* Pricing info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Pricing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!catalogMode && canViewCost && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Purchase Price / Stock Unit</span>
                  <span className="font-medium">{formatCurrency(costPrice || 0)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Selling Price</span>
                <span className="font-semibold text-emerald-600">{formatCurrency(sellingPrice || 0)}</span>
              </div>
              {!catalogMode && canViewCost && (
                <div className="flex justify-between text-sm pt-2 border-t border-border">
                  <span className="text-muted-foreground">Margin</span>
                  <span className="font-semibold">
                    {costPrice > 0
                      ? `${Math.round(((sellingPrice - costPrice) / costPrice) * 100)}%`
                      : '—'}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Stock Movements tab */}
      {activeSection === 'transactions' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Stock Movements</CardTitle>
          </CardHeader>
          <CardContent>
            <InventoryTimeline transactions={normalizedMovements} />
          </CardContent>
        </Card>
      )}

      {/* Purchase History tab */}
      {activeSection === 'purchases' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Purchase History</CardTitle>
          </CardHeader>
          <CardContent>
            {(!purchases || purchases.length === 0) ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No purchase history found.</p>
            ) : (
              <div className="space-y-1">
                {purchases.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 flex items-center justify-center">
                        <ShoppingCart className="size-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">{p.purchase_bill?.invoice_ref || p.purchase_bill_id}</div>
                        <div className="text-xs text-muted-foreground">
                          {p.purchase_bill?.supplier?.name || p.supplier_name || ''} &middot; {p.purchase_bill?.date || p.date}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">×{p.purchase_quantity}{canViewCost ? ` @ ${formatCurrency(p.unit_cost)}` : ''}</div>
                      {canViewCost && <div className="text-xs text-muted-foreground">{formatCurrency(p.total_cost)}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sales History tab */}
      {activeSection === 'sales' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Sales History</CardTitle>
          </CardHeader>
          <CardContent>
            {(!sales || sales.length === 0) ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No sales history found.</p>
            ) : (
              <div className="space-y-1">
                {sales.map((s: any) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 flex items-center justify-center">
                        <ClipboardList className="size-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">{s.sale?.invoice_number || s.sale_id}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.sale?.customer?.name || s.customer_name || ''} &middot; {s.sale?.date || s.date}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">×{s.base_quantity} @ {formatCurrency(s.unit_price)}</div>
                      <div className="text-xs text-muted-foreground">{formatCurrency(s.total)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Production History tab */}
      {activeSection === 'production' && production.can_view && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card size="sm"><CardContent className="p-4"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Entries</div><div className="mt-1 text-lg font-bold tabular-nums">{production.summary.total_entries ?? 0}</div></CardContent></Card>
            <Card size="sm"><CardContent className="p-4"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Produced</div><div className="mt-1 text-lg font-bold tabular-nums">{Number(production.summary.total_quantity ?? 0).toLocaleString()} {production.summary.stock_unit_name}</div></CardContent></Card>
            <Card size="sm"><CardContent className="p-4"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Latest stock cost</div><div className="mt-1 text-lg font-bold tabular-nums">{production.summary.latest_unit_cost != null ? formatCurrency(production.summary.latest_unit_cost) : '—'}</div></CardContent></Card>
            <Card size="sm"><CardContent className="p-4"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Latest production</div><div className="mt-1 text-sm font-bold">{production.summary.last_production_date ? formatDate(production.summary.last_production_date) : '—'}</div></CardContent></Card>
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-sm">Production history</CardTitle>
              {production.can_create && (
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => router.visit(`/warehouse/production/create?product_id=${product.id}`)}>
                  <Factory className="size-3.5" /> Record production
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {production.entries.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No production entries for this product yet.</p>
              ) : (
                <div className="space-y-1">
                  {production.entries.map((entry) => (
                    <button key={entry.id} onClick={() => router.visit(`/warehouse/production/${entry.id}`)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted/50">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Factory className="size-4" /></div>
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-medium">{entry.entry_number}</div>
                          <div className="text-[11px] text-muted-foreground">{entry.production_date ? formatDate(entry.production_date) : '—'}{entry.created_by ? ` · ${entry.created_by}` : ''}</div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-sm font-semibold tabular-nums">{entry.quantity.toLocaleString()} {production.summary.stock_unit_name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {entry.entered_quantity != null && entry.entered_unit_name ? `${entry.entered_quantity.toLocaleString()} ${entry.entered_unit_name} · ` : ''}
                          {formatCurrency(entry.unit_cost)} / unit
                        </div>
                        <Badge variant="outline" className="mt-1 text-[10px]">{entry.status}</Badge>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Adjust Stock Dialog */}
      {!catalogMode && (
        <AdjustStockDialog
          open={showAdjust}
          onOpenChange={setShowAdjust}
          productId={product.id}
          productName={product.name}
          currentStock={product.stock_quantity}
          stockUnit={unitName}
        />
      )}

      {/* ── Delete Product Dialog ── */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md gap-0 p-0">
          {canDelete ? (
            <>
              <DialogHeader className="p-5 pb-0">
                <DialogTitle className="text-base text-red-600 flex items-center gap-2">
                  <Trash2 className="size-4" />
                  {catalogMode ? 'Delete Template' : 'Delete Product'}
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground pt-1">
                  {catalogMode
                    ? 'This permanently removes the template. Products already imported from it are unaffected.'
                    : "This moves the product to the Recycle Bin, where you can restore it later. Products used in sales or purchases can't be deleted — archive those instead."}
                </DialogDescription>
              </DialogHeader>
              <div className="p-5 space-y-4">
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3 text-sm">
                  <p className="font-medium text-amber-700 dark:text-amber-400">Impact preview:</p>
                  <ul className="mt-1.5 text-xs text-amber-600 dark:text-amber-300 space-y-0.5">
                    <li>• Product moved to Recycle Bin</li>
                    <li>• Historical transactions preserved</li>
                    <li>• Inventory not affected</li>
                  </ul>
                </div>
                <div>
                  <label htmlFor="delete-reason" className="text-xs font-medium text-muted-foreground mb-1.5 block">Reason for deletion</label>
                  <textarea
                    id="delete-reason"
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="e.g. No longer sold, duplicate entry..."
                    rows={3}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 resize-none"
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowDeleteDialog(false)} className="flex-1" disabled={processing}>Cancel</Button>
                  <Button variant="destructive" onClick={() => {
                    const reason = actionReason.trim() || 'No reason provided'
                    run({
                      url: `${detailBasePath}/${product.id}`,
                      method: 'delete',
                      data: { reason },
                      onDone: () => setShowDeleteDialog(false),
                    })
                  }} className="flex-1 gap-1.5" disabled={processing}>
                    <Trash2 className="size-3.5" /> {processing ? 'Deleting...' : catalogMode ? 'Delete Template' : 'Delete Product'}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <DialogHeader className="p-5 pb-0">
                <DialogTitle className="text-base text-red-600 flex items-center gap-2">
                  <Trash2 className="size-4" />
                  Can't delete this product
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground pt-1">
                  {usageText
                    ? `This product is used in ${usageText}, so it can't be deleted — deleting it would break those records.`
                    : "This product has transaction history, so it can't be deleted — deleting it would break those records."}
                </DialogDescription>
              </DialogHeader>
              <div className="p-5 space-y-4">
                <p className="text-sm text-muted-foreground">
                  Archive it instead. Archiving hides it from new transactions while keeping its history, and you can restore it later.
                </p>
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3 text-sm">
                  <p className="font-medium text-amber-700 dark:text-amber-400">What archiving does:</p>
                  <ul className="mt-1.5 text-xs text-amber-600 dark:text-amber-300 space-y-0.5">
                    <li>• Product hidden from new transactions</li>
                    <li>• Historical records remain intact</li>
                    <li>• Can be unarchived later</li>
                  </ul>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowDeleteDialog(false)} className="flex-1">Cancel</Button>
                  <Button onClick={() => { setShowDeleteDialog(false); setActionReason(''); setShowArchiveDialog(true) }} className="flex-1 gap-1.5 bg-amber-600 text-white hover:bg-amber-700 dark:hover:bg-amber-500">
                    <Archive className="size-3.5" /> Archive instead
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Archive Product Dialog ── */}
      <Dialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <DialogContent className="sm:max-w-md gap-0 p-0">
          <DialogHeader className="p-5 pb-0">
            <DialogTitle className="text-base text-amber-600 flex items-center gap-2">
              <Archive className="size-4" />
              {catalogMode ? 'Retire Template' : 'Archive Product'}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-1">
              {catalogMode
                ? 'Retiring hides the template from the import picker. Existing imported products keep working.'
                : 'Archiving hides the product from sales, purchases and reports while keeping its history intact. It can be unarchived at any time.'}
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 space-y-4">
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3 text-sm">
              <p className="font-medium text-amber-700 dark:text-amber-400">Impact preview:</p>
              <ul className="mt-1.5 text-xs text-amber-600 dark:text-amber-300 space-y-0.5">
                <li>• Product hidden from new transactions</li>
                <li>• Historical records remain intact</li>
                <li>• Can be unarchived later</li>
                {product.stock_quantity > 0 && canViewCost && (
                  <li>
                    • {product.stock_quantity} {unitName} worth {formatCurrency(product.stock_quantity * costPrice)} drops
                    out of stock value and reports while archived
                  </li>
                )}
              </ul>
            </div>
            <div>
              <label htmlFor="archive-reason" className="text-xs font-medium text-muted-foreground mb-1.5 block">Reason for archiving</label>
              <textarea
                id="archive-reason"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="e.g. Discontinued, seasonal product..."
                rows={3}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 resize-none"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowArchiveDialog(false)} className="flex-1" disabled={processing}>Cancel</Button>
              <Button variant="outline" onClick={() => {
                const reason = actionReason.trim() || 'No reason provided'
                run({
                  url: `${detailBasePath}/${product.id}/archive`,
                  method: 'post',
                  data: { reason },
                  onDone: () => setShowArchiveDialog(false),
                })
              }} className="flex-1 gap-1.5 border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:hover:bg-amber-950/20" disabled={processing}>
                <Archive className="size-3.5" /> {processing ? 'Saving...' : catalogMode ? 'Retire Template' : 'Archive Product'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Unarchive Product Dialog ── */}
      <Dialog open={showUnarchiveDialog} onOpenChange={setShowUnarchiveDialog}>
        <DialogContent className="sm:max-w-md gap-0 p-0">
          <DialogHeader className="p-5 pb-0">
            <DialogTitle className="text-base text-emerald-600 flex items-center gap-2">
              <ArchiveRestore className="size-4" />
              {catalogMode ? 'Restore Template' : 'Unarchive Product'}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-1">
              {catalogMode
                ? 'This makes the template available in the import picker again.'
                : 'This makes the product available again for sales, purchases and reports.'}
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 space-y-4">
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 p-3 text-sm">
              <p className="font-medium text-emerald-700 dark:text-emerald-400">What unarchiving does:</p>
              <ul className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-300 space-y-0.5">
                <li>• Product appears in inventory and all pickers again</li>
                <li>• Counts toward stock value and low-stock alerts</li>
                <li>• Stock and history are unchanged</li>
              </ul>
            </div>
            <div>
              <label htmlFor="unarchive-reason" className="text-xs font-medium text-muted-foreground mb-1.5 block">Reason for unarchiving</label>
              <textarea
                id="unarchive-reason"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="e.g. Selling this product again..."
                rows={3}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 resize-none"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowUnarchiveDialog(false)} className="flex-1" disabled={processing}>Cancel</Button>
              <Button onClick={() => {
                const reason = actionReason.trim() || 'No reason provided'
                run({
                  url: `${detailBasePath}/${product.id}/unarchive`,
                  method: 'post',
                  data: { reason },
                  onDone: () => setShowUnarchiveDialog(false),
                })
              }} className="flex-1 gap-1.5" disabled={processing}>
                <ArchiveRestore className="size-3.5" /> {processing ? 'Saving...' : catalogMode ? 'Restore Template' : 'Unarchive Product'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
