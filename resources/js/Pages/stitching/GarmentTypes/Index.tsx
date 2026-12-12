import { useMemo, useState } from 'react'
import { Head, router } from '@inertiajs/react'
import { BookOpen, Check, Pencil, Plus, Ruler, Scissors, Search, TriangleAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { CatalogTemplate, ManagedGarmentType, ManagedMeasurementField } from '@/features/stitching/types'
import { cn } from '@/lib/utils'

interface GarmentTypesIndexProps {
  garmentTypes: ManagedGarmentType[]
  units: string[]
  catalog: CatalogTemplate[]
}

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring'

export default function GarmentTypesPage({ garmentTypes, units, catalog }: GarmentTypesIndexProps) {
  const [typeDialog, setTypeDialog] = useState(false)
  const [editingType, setEditingType] = useState<ManagedGarmentType | null>(null)
  const [typeName, setTypeName] = useState('')
  const [typeCode, setTypeCode] = useState('')
  const [typeDescription, setTypeDescription] = useState('')
  const [typeSort, setTypeSort] = useState('0')
  const [typeActive, setTypeActive] = useState(true)

  const [fieldDialog, setFieldDialog] = useState(false)
  const [fieldType, setFieldType] = useState<ManagedGarmentType | null>(null)
  const [editingField, setEditingField] = useState<ManagedMeasurementField | null>(null)
  const [fieldCode, setFieldCode] = useState('')
  const [fieldLabel, setFieldLabel] = useState('')
  const [fieldUnit, setFieldUnit] = useState(units[0] ?? 'in')
  const [fieldHelp, setFieldHelp] = useState('')
  const [fieldSort, setFieldSort] = useState('0')
  const [fieldRequired, setFieldRequired] = useState(false)
  const [fieldActive, setFieldActive] = useState(true)

  const [catalogOpen, setCatalogOpen] = useState(false)
  const [catalogSearch, setCatalogSearch] = useState('')
  const [catalogCategory, setCatalogCategory] = useState<string>('all')
  const [catalogProcessing, setCatalogProcessing] = useState<string | null>(null)
  const [catalogErrors, setCatalogErrors] = useState<Record<string, string>>({})

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)

  const filteredCatalog = useMemo(() => {
    const search = catalogSearch.trim().toLowerCase()

    return catalog.filter((template) => {
      if (catalogCategory !== 'all' && template.category !== catalogCategory) return false
      if (search === '') return true
      return (
        template.name.toLowerCase().includes(search) ||
        template.description.toLowerCase().includes(search)
      )
    })
  }, [catalog, catalogSearch, catalogCategory])

  const catalogInstalled = catalog.filter((template) => template.installed).length
  const catalogPending = catalog.filter((template) => !template.installed && !template.conflict).length

  const installTemplate = (template: CatalogTemplate) => {
    setCatalogErrors({})
    setCatalogProcessing(template.key)
    router.post(`/stitching/garment-types/catalog/${template.key}`, {}, {
      preserveScroll: true,
      preserveState: true,
      onFinish: () => setCatalogProcessing(null),
      onError: (serverErrors: Record<string, string>) => setCatalogErrors(serverErrors),
    })
  }

  const installAll = () => {
    setCatalogErrors({})
    setCatalogProcessing('all')
    router.post('/stitching/garment-types/catalog', {}, {
      preserveScroll: true,
      preserveState: true,
      onFinish: () => setCatalogProcessing(null),
      onError: (serverErrors: Record<string, string>) => setCatalogErrors(serverErrors),
    })
  }

  const openTypeCreate = () => {
    setEditingType(null)
    setTypeName('')
    setTypeCode('')
    setTypeDescription('')
    setTypeSort('0')
    setTypeActive(true)
    setErrors({})
    setTypeDialog(true)
  }

  const openTypeEdit = (type: ManagedGarmentType) => {
    setEditingType(type)
    setTypeName(type.name)
    setTypeCode(type.code ?? '')
    setTypeDescription(type.description ?? '')
    setTypeSort(String(type.sort_order))
    setTypeActive(type.is_active)
    setErrors({})
    setTypeDialog(true)
  }

  const submitType = () => {
    const payload = {
      name: typeName,
      code: typeCode || null,
      description: typeDescription || null,
      sort_order: Number(typeSort) || 0,
      is_active: typeActive,
    }
    const options = {
      preserveScroll: true,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onSuccess: () => setTypeDialog(false),
      onError: (serverErrors: Record<string, string>) => setErrors(serverErrors),
    }

    if (editingType) {
      router.put(`/stitching/garment-types/${editingType.id}`, payload, options)
    } else {
      router.post('/stitching/garment-types', payload, options)
    }
  }

  const openFieldCreate = (type: ManagedGarmentType) => {
    setFieldType(type)
    setEditingField(null)
    setFieldCode('')
    setFieldLabel('')
    setFieldUnit(units[0] ?? 'in')
    setFieldHelp('')
    setFieldSort(String(type.fields.length))
    setFieldRequired(false)
    setFieldActive(true)
    setErrors({})
    setFieldDialog(true)
  }

  const openFieldEdit = (type: ManagedGarmentType, field: ManagedMeasurementField) => {
    setFieldType(type)
    setEditingField(field)
    setFieldCode(field.code)
    setFieldLabel(field.label)
    setFieldUnit(field.unit)
    setFieldHelp(field.help_text ?? '')
    setFieldSort(String(field.sort_order))
    setFieldRequired(field.is_required)
    setFieldActive(field.is_active)
    setErrors({})
    setFieldDialog(true)
  }

  const submitField = () => {
    if (!fieldType) return

    const payload = {
      label: fieldLabel,
      unit: fieldUnit,
      help_text: fieldHelp.trim() || null,
      sort_order: Number(fieldSort) || 0,
      is_required: fieldRequired,
      is_active: fieldActive,
      ...(editingField ? {} : { code: fieldCode }),
    }

    const options = {
      preserveScroll: true,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onSuccess: () => setFieldDialog(false),
      onError: (serverErrors: Record<string, string>) => setErrors(serverErrors),
    }

    if (editingField) {
      router.put(`/stitching/garment-types/${fieldType.id}/fields/${editingField.id}`, payload, options)
    } else {
      router.post(`/stitching/garment-types/${fieldType.id}/fields`, payload, options)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Head title="Garment Types" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <Scissors className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Stitching</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Garment Types &amp; Measurements</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Each garment type defines the measurement fields an order collects. Field codes are permanent; deactivate a
            field instead of deleting it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={() => setCatalogOpen(true)}>
            <BookOpen className="size-4" />
            Browse Garment Templates
          </Button>
          <Button size="sm" className="h-9 gap-1.5 shadow-sm" onClick={openTypeCreate}>
            <Plus className="size-4" />
            Add Garment Type
          </Button>
        </div>
      </div>

      {garmentTypes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          <Scissors className="mx-auto mb-2 size-10 text-muted-foreground/30" />
          <p>No garment types yet. Add one to start taking stitching orders.</p>
          <Button variant="outline" size="sm" className="mt-3 gap-1.5" onClick={() => setCatalogOpen(true)}>
            <BookOpen className="size-3.5" />
            Browse Garment Templates
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {garmentTypes.map((type) => (
            <div key={type.id} className="rounded-xl border border-border bg-background">
              <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-semibold">{type.name}</h2>
                    {type.code && <span className="font-mono text-[10px] text-muted-foreground">{type.code}</span>}
                    {type.catalog_key && (
                      <Badge variant="outline" className="text-[10px]">
                        Template
                      </Badge>
                    )}
                    <Badge variant={type.is_active ? 'secondary' : 'outline'} className="text-[10px]">
                      {type.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  {type.description && <p className="mt-0.5 text-xs text-muted-foreground">{type.description}</p>}
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => openTypeEdit(type)} aria-label={`Edit ${type.name}`}>
                  <Pencil className="size-3.5" />
                </Button>
              </div>

              <div className="space-y-2 p-4">
                {type.fields.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No measurement fields yet.</p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {type.fields.map((field) => (
                      <li key={field.id} className="flex items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm">
                            <span className="truncate">{field.label}</span>
                            {field.is_required && <span className="text-destructive">*</span>}
                            {!field.is_active && (
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">off</span>
                            )}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            <span className="font-mono">{field.code}</span> · {field.unit}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openFieldEdit(type, field)}
                          aria-label={`Edit ${field.label}`}
                        >
                          <Pencil className="size-3" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}

                <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={() => openFieldCreate(type)}>
                  <Plus className="size-3.5" />
                  Add measurement field
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={typeDialog} onOpenChange={setTypeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingType ? 'Edit garment type' : 'New garment type'}</DialogTitle>
            <DialogDescription>Garment types are per company and can be deactivated at any time.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Name *</span>
              <Input value={typeName} onChange={(event) => setTypeName(event.target.value)} placeholder="e.g. Shalwar Kameez" />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Code</span>
                <Input value={typeCode} onChange={(event) => setTypeCode(event.target.value)} placeholder="shalwar_kameez" />
                {errors.code && <p className="text-xs text-destructive">{errors.code}</p>}
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Sort order</span>
                <Input type="number" min={0} value={typeSort} onChange={(event) => setTypeSort(event.target.value)} />
              </label>
            </div>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Description</span>
              <textarea
                value={typeDescription}
                onChange={(event) => setTypeDescription(event.target.value)}
                rows={2}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={typeActive}
                onChange={(event) => setTypeActive(event.target.checked)}
              />
              Active
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTypeDialog(false)} disabled={processing}>
              Cancel
            </Button>
            <Button onClick={submitType} disabled={processing}>
              {processing ? 'Saving…' : editingType ? 'Save changes' : 'Create garment type'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={fieldDialog} onOpenChange={setFieldDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingField ? `Edit ${editingField.label}` : `Add field to ${fieldType?.name ?? 'garment'}`}
            </DialogTitle>
            <DialogDescription>
              Field codes are stable and cannot be renamed. Deactivate a field to stop using it; historical orders keep
              their snapshot.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Code *</span>
                <Input
                  value={fieldCode}
                  onChange={(event) => setFieldCode(event.target.value)}
                  disabled={Boolean(editingField)}
                  placeholder="e.g. chest"
                />
                {errors.code && <p className="text-xs text-destructive">{errors.code}</p>}
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Label *</span>
                <Input value={fieldLabel} onChange={(event) => setFieldLabel(event.target.value)} placeholder="e.g. Chest" />
                {errors.label && <p className="text-xs text-destructive">{errors.label}</p>}
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Unit *</span>
                <select value={fieldUnit} onChange={(event) => setFieldUnit(event.target.value)} className={selectClass}>
                  {units.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Sort order</span>
                <Input type="number" min={0} value={fieldSort} onChange={(event) => setFieldSort(event.target.value)} />
              </label>
            </div>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Help text (optional)</span>
              <Input
                value={fieldHelp}
                onChange={(event) => setFieldHelp(event.target.value)}
                placeholder="Short measuring hint shown under the input"
                maxLength={255}
              />
              {errors.help_text && <p className="text-xs text-destructive">{errors.help_text}</p>}
            </label>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={fieldRequired}
                  onChange={(event) => setFieldRequired(event.target.checked)}
                />
                Required
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={fieldActive}
                  onChange={(event) => setFieldActive(event.target.checked)}
                />
                Active
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFieldDialog(false)} disabled={processing}>
              Cancel
            </Button>
            <Button onClick={submitField} disabled={processing}>
              {processing ? 'Saving…' : editingField ? 'Save field' : 'Add field'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={catalogOpen} onOpenChange={setCatalogOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Garment templates</DialogTitle>
            <DialogDescription>
              Popular Pakistani garments with ready-made measurement fields. Installed templates stay fully editable:
              rename fields, deactivate them, add your own or change the order.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-48 flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Search garments…"
                className="h-9 pl-9"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { value: 'all', label: 'All' },
                { value: 'men', label: "Men's" },
                { value: 'women', label: "Women's" },
                { value: 'children', label: "Children's" },
              ].map((category) => (
                <button
                  key={category.value}
                  type="button"
                  onClick={() => setCatalogCategory(category.value)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    catalogCategory === category.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </div>

          {catalogErrors.template && <p className="text-xs text-destructive">{catalogErrors.template}</p>}

          <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
            {filteredCatalog.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">No templates match this search.</div>
            ) : (
              filteredCatalog.map((template) => (
                <div
                  key={template.key}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3',
                    template.installed ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/5' : 'border-border',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-medium">{template.name}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {template.category_label}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {template.field_count} fields · {template.unit}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{template.description}</p>
                    {template.conflict && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                        <TriangleAlert className="size-3" />
                        A garment with this name already exists without a catalog key.
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {template.installed ? (
                      <>
                        <Badge variant="secondary" className="gap-1 text-[10px]">
                          <Check className="size-3" />
                          Installed
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const type = garmentTypes.find((candidate) => candidate.id === template.garment_type_id)
                            if (type) openTypeEdit(type)
                            setCatalogOpen(false)
                          }}
                        >
                          Edit
                        </Button>
                      </>
                    ) : template.conflict ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const type = garmentTypes.find((candidate) => candidate.id === template.garment_type_id)
                          if (type) openTypeEdit(type)
                          setCatalogOpen(false)
                        }}
                      >
                        Open existing
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => installTemplate(template)}
                        disabled={catalogProcessing !== null}
                      >
                        {catalogProcessing === template.key ? 'Installing…' : 'Install'}
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter className="items-center justify-between sm:flex-row">
            <span className="text-[11px] text-muted-foreground">
              {catalogInstalled} of {catalog.length} installed
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCatalogOpen(false)}>
                Close
              </Button>
              <Button onClick={installAll} disabled={catalogProcessing !== null || catalogPending === 0}>
                {catalogProcessing === 'all' ? 'Installing…' : 'Install complete starter catalog'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
