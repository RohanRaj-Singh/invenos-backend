import { useMemo, useState } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import { ArrowLeft, Check, PackagePlus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ImportProduct {
  id: number
  name: string
  sku: string
  barcode: string | null
  category: { id: number; name: string } | null
  already_imported: boolean
  selling_units: { name: string; sale_price: number; quantity: number }[]
}

interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export default function CatalogImportPage() {
  const { props } = usePage<any>()
  return (
    <CatalogImport
      products={props.products || []}
      categories={props.categories || []}
      meta={props.meta || {}}
      filters={props.filters || {}}
    />
  )
}

function CatalogImport({
  products = [],
  categories = [],
  meta = {} as Meta,
  filters = {},
}: {
  products: ImportProduct[]
  categories: { id: number; name: string }[]
  meta: Meta
  filters: { search?: string; category_id?: number | null; per_page?: number }
}) {
  const [search, setSearch] = useState(filters.search || '')
  const [category, setCategory] = useState<string>(filters.category_id ? String(filters.category_id) : 'all')
  const [selected, setSelected] = useState<number[]>([])
  const [importing, setImporting] = useState(false)

  const adoptedCount = useMemo(
    () => products.filter((p) => p.already_imported).length,
    [products],
  )

  const selectable = products.filter((p) => !p.already_imported)
  const allSelected = selectable.length > 0 && selectable.every((p) => selected.includes(p.id))

  function navigate(page = 1, next?: { search?: string; category?: string }) {
    const nextSearch = next?.search ?? search
    const nextCategory = next?.category ?? category
    router.get('/inventory/catalog', {
      search: nextSearch,
      category_id: nextCategory === 'all' ? '' : nextCategory,
      per_page: filters.per_page || 25,
      page,
    }, { preserveState: true, preserveScroll: true, replace: true, only: ['products', 'meta', 'filters'] })
  }

  function toggle(id: number) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function togglePage() {
    if (allSelected) {
      setSelected((prev) => prev.filter((id) => !selectable.some((p) => p.id === id)))
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...selectable.map((p) => p.id)])))
    }
  }

  function submit() {
    if (selected.length === 0 || importing) return
    setImporting(true)
    router.post('/inventory/catalog', { product_ids: selected }, {
      onSuccess: () => {
        toast.success('Products added to inventory')
        setSelected([])
        router.visit('/inventory')
      },
      onError: (errors) => toast.error(String(Object.values(errors)[0] || 'Could not add products')),
      onFinish: () => setImporting(false),
    })
  }

  return (
    <>
      <Head title="Add Products" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <button
              onClick={() => router.visit('/inventory')}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2"
            >
              <ArrowLeft className="size-3.5" /> Back to Inventory
            </button>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Import Products</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Import templates from your organization's catalog. Each import creates your own copy — editing it later never changes the template or another company's product.
            </p>
          </div>
          <Button onClick={submit} disabled={selected.length === 0 || importing} className="gap-1.5 shrink-0">
            <PackagePlus className="size-4" />
            {importing ? 'Importing...' : `Import ${selected.length || ''} Product${selected.length === 1 ? '' : 's'}`}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') navigate(1) }}
              placeholder="Search catalog by name, SKU, or barcode..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring"
            />
          </div>
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); navigate(1, { category: e.target.value }) }}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {meta.total ?? products.length} catalog products · {adoptedCount} on this page already imported
          </span>
          <button onClick={togglePage} disabled={selectable.length === 0} className="font-medium text-primary disabled:opacity-40">
            {allSelected ? 'Clear page' : 'Select page'}
          </button>
        </div>

        <div className="rounded-xl border border-border divide-y divide-border overflow-hidden">
          {products.length === 0 && (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No catalog products match this search.
            </div>
          )}

          {products.map((product) => {
            const adopted = product.already_imported
            const checked = selected.includes(product.id)

            return (
              <label
                key={product.id}
                className={cn(
                  'flex items-center gap-3 p-3.5 transition-colors',
                  adopted ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-muted/40',
                )}
              >
                <span className={cn(
                  'flex items-center justify-center size-5 rounded border shrink-0',
                  checked ? 'bg-primary border-primary text-primary-foreground' : 'border-input',
                )}>
                  {checked && <Check className="size-3.5" />}
                </span>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  disabled={adopted}
                  onChange={() => toggle(product.id)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{product.name}</span>
                    {adopted && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        Imported
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {product.sku}
                    {product.category ? ` · ${product.category.name}` : ''}
                  </div>
                </div>
                <span className="text-sm font-medium tabular-nums shrink-0">
                  {formatCurrency(Number(product.selling_units?.[0]?.sale_price ?? 0))}
                </span>
              </label>
            )
          })}
        </div>

        {meta.last_page > 1 && (
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" disabled={meta.current_page <= 1} onClick={() => navigate(meta.current_page - 1)}>
              Prev
            </Button>
            <span className="text-xs text-muted-foreground">Page {meta.current_page} of {meta.last_page}</span>
            <Button variant="outline" size="sm" disabled={meta.current_page >= meta.last_page} onClick={() => navigate(meta.current_page + 1)}>
              Next
            </Button>
          </div>
        )}
      </div>
    </>
  )
}
