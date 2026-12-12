import { useState } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import { Pencil, Plus, Ruler, Search, Trash2, X } from 'lucide-react'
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
import { ConfirmActionDialog } from '@/features/shared/ConfirmActionDialog'
import { CustomerPicker } from '@/features/stitching/CustomerPicker'
import { MeasurementInputs } from '@/features/stitching/MeasurementInputs'
import { Pagination } from '@/features/stitching/Pagination'
import { fieldValuesFromProfile, garmentTypeFor } from '@/features/stitching/measurements'
import type {
  CustomerOption,
  GarmentType,
  MeasurementProfileRow,
  PaginationMeta,
} from '@/features/stitching/types'
import { formatDate } from '@/lib/format'

interface MeasurementsIndexProps {
  profiles: MeasurementProfileRow[]
  meta: PaginationMeta
  filters: { search: string; garment_type_id: number | '' }
  garmentTypes: GarmentType[]
  units: string[]
  recentCustomers: CustomerOption[]
  customerCreateUrl: string
  lookupUrl: string
}

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring disabled:opacity-60'

export default function MeasurementProfilesPage({
  profiles,
  meta,
  filters,
  garmentTypes,
  units,
  recentCustomers,
  customerCreateUrl,
  lookupUrl,
}: MeasurementsIndexProps) {
  const [search, setSearch] = useState(filters?.search ?? '')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<MeasurementProfileRow | null>(null)
  const [customer, setCustomer] = useState<CustomerOption | null>(null)
  const [garmentTypeId, setGarmentTypeId] = useState<number | ''>('')
  const [name, setName] = useState('')
  const [unit, setUnit] = useState(units[0] ?? 'in')
  const [measurements, setMeasurements] = useState<Record<number, string>>({})
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<MeasurementProfileRow | null>(null)
  const { errors: pageErrors } = usePage().props as unknown as { errors: Record<string, string> }

  const fields = garmentTypeFor(garmentTypes, garmentTypeId)?.fields ?? []

  const applyFilters = (patch: Record<string, unknown> = {}) => {
    router.get(
      '/stitching/measurement-profiles',
      {
        search,
        garment_type_id: filters?.garment_type_id ?? '',
        ...patch,
      },
      { preserveState: true, preserveScroll: true, replace: true },
    )
  }

  const openCreate = () => {
    setEditing(null)
    setCustomer(null)
    setGarmentTypeId('')
    setName('')
    setUnit(units[0] ?? 'in')
    setMeasurements({})
    setNotes('')
    setErrors({})
    setOpen(true)
  }

  const openEdit = (profile: MeasurementProfileRow) => {
    setEditing(profile)
    setCustomer(profile.contact ? { id: profile.contact.id, name: profile.contact.name, phone: profile.contact.phone } : null)
    setGarmentTypeId(profile.garment_type?.id ?? '')
    setName(profile.name)
    setUnit(profile.unit)

    const type = garmentTypes.find((candidate) => candidate.id === profile.garment_type?.id)
    setMeasurements(type ? fieldValuesFromProfile(type.fields, profile.measurements) : {})
    setNotes(profile.notes ?? '')
    setErrors({})
    setOpen(true)
  }

  const changeGarmentType = (value: string) => {
    const id = value === '' ? '' : Number(value)
    const type = garmentTypeFor(garmentTypes, id)
    const next: Record<number, string> = {}
    for (const field of type?.fields ?? []) next[field.id] = ''
    setGarmentTypeId(id)
    setMeasurements(next)
  }

  const submit = () => {
    setErrors({})

    if (!customer) {
      setErrors({ contact_id: 'Select a customer.' })
      return
    }

    if (garmentTypeId === '') {
      setErrors({ garment_type_id: 'Select a garment type.' })
      return
    }

    const values = Object.fromEntries(
      fields
        .filter((field) => (measurements[field.id] ?? '').trim() !== '')
        .map((field) => [field.code, measurements[field.id]]),
    )

    const payload = editing
      ? {
          name,
          unit,
          measurements: values,
          notes: notes || null,
        }
      : {
          contact_id: customer.id,
          garment_type_id: garmentTypeId,
          name,
          unit,
          measurements: values,
          notes: notes || null,
        }

    const options = {
      preserveScroll: true,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onSuccess: () => setOpen(false),
      onError: (serverErrors: Record<string, string>) => setErrors(serverErrors),
    }

    if (editing) {
      router.put(`/stitching/measurement-profiles/${editing.id}`, payload, options)
    } else {
      router.post('/stitching/measurement-profiles', payload, options)
    }
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    router.delete(`/stitching/measurement-profiles/${deleteTarget.id}`, {
      preserveScroll: true,
      onFinish: () => setDeleteTarget(null),
    })
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Head title="Measurement Profiles" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <Ruler className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Stitching</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Measurement Profiles</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Saved measurements per customer and garment. Orders copy them and never change them.
          </p>
        </div>
        <Button size="sm" className="h-9 gap-1.5 shadow-sm" onClick={openCreate}>
          <Plus className="size-4" />
          New Profile
        </Button>
      </div>

      {(pageErrors?.profile || pageErrors?.measurements) && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {pageErrors.profile ?? pageErrors.measurements}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') applyFilters({ search })
            }}
            placeholder="Customer name or phone…"
            className="h-10 pl-9"
          />
        </div>
        <select
          value={filters?.garment_type_id ?? ''}
          onChange={(event) => applyFilters({ garment_type_id: event.target.value })}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
        >
          <option value="">All garment types</option>
          {garmentTypes.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-border md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Garment</th>
              <th className="px-4 py-3">Profile</th>
              <th className="px-4 py-3">Measurements</th>
              <th className="px-4 py-3">Updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {profiles.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-sm text-muted-foreground">
                  <Ruler className="mx-auto mb-2 size-8 text-muted-foreground/30" />
                  No measurement profiles yet.
                </td>
              </tr>
            ) : (
              profiles.map((profile) => (
                <tr key={profile.id} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3.5">
                    <div className="text-sm font-medium">{profile.contact?.name ?? 'Deleted customer'}</div>
                    <div className="text-[11px] text-muted-foreground">{profile.contact?.phone}</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground">{profile.garment_type?.name ?? 'Inactive type'}</td>
                  <td className="px-4 py-3.5 text-sm">{profile.name}</td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground">
                    {Object.keys(profile.measurements ?? {}).length} fields · {profile.unit}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">{formatDate((profile as { updated_at?: string }).updated_at)}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(profile)} aria-label="Edit profile">
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(profile)}
                        aria-label="Delete profile"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {profiles.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            <Ruler className="mx-auto mb-2 size-10 text-muted-foreground/30" />
            No measurement profiles yet.
          </div>
        ) : (
          profiles.map((profile) => (
            <div key={profile.id} className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{profile.contact?.name ?? 'Deleted customer'}</div>
                  <div className="truncate text-xs text-muted-foreground">{profile.contact?.phone}</div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(profile)} aria-label="Edit profile">
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    onClick={() => setDeleteTarget(profile)}
                    aria-label="Delete profile"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span className="rounded-full bg-muted px-2 py-0.5">{profile.garment_type?.name ?? 'Inactive type'}</span>
                <span>{profile.name}</span>
                <span>· {Object.keys(profile.measurements ?? {}).length} fields</span>
                <span>· {profile.unit}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <Pagination meta={meta} url="/stitching/measurement-profiles" query={{ ...filters, search }} label="profiles" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit measurement profile' : 'New measurement profile'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Changing this profile does not change past orders; they keep their own snapshot.'
                : 'Measurements here are a template. Orders copy them and can be adjusted independently.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {editing ? (
              <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm">
                <span className="font-medium">{editing.contact?.name ?? 'Deleted customer'}</span>
                <span className="ml-2 text-xs text-muted-foreground">{editing.contact?.phone}</span>
              </div>
            ) : (
              <div>
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Customer *</span>
                <CustomerPicker
                  value={customer}
                  onChange={setCustomer}
                  recentCustomers={recentCustomers}
                  lookupUrl={lookupUrl}
                  createUrl={customerCreateUrl}
                  error={errors.contact_id}
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Garment type *</span>
                <select
                  value={garmentTypeId}
                  onChange={(event) => changeGarmentType(event.target.value)}
                  className={selectClass}
                  disabled={Boolean(editing)}
                >
                  <option value="">Select a garment…</option>
                  {garmentTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
                {errors.garment_type_id && <p className="text-xs text-destructive">{errors.garment_type_id}</p>}
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Profile name *</span>
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Regular shirt" />
                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
              </label>
            </div>

            <label className="space-y-1 sm:max-w-40">
              <span className="text-[11px] font-medium text-muted-foreground">Unit *</span>
              <select value={unit} onChange={(event) => setUnit(event.target.value)} className={selectClass}>
                {units.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Measurements</span>
              <MeasurementInputs
                fields={fields}
                values={measurements}
                onChange={(fieldId, value) => setMeasurements((previous) => ({ ...previous, [fieldId]: value }))}
              />
              {errors.measurements && <p className="text-xs text-destructive">{errors.measurements}</p>}
            </div>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Notes</span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
              />
            </label>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={processing}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={processing}>
              {processing ? 'Saving…' : editing ? 'Save changes' : 'Create profile'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={deleteTarget !== null}
        onOpenChange={(value) => {
          if (!value) setDeleteTarget(null)
        }}
        title="Delete measurement profile?"
        description="This only removes the saved template. Orders keep their own measurement snapshot."
        confirmLabel="Delete profile"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
