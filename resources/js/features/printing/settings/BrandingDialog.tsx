import { useEffect, useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import Cropper from 'react-easy-crop'
import { ZoomIn, ZoomOut } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import ConfirmDialog from './ConfirmDialog'
import type { Dict } from './types'

interface BrandingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  branding: Dict
  onSaved: () => void
}

export default function BrandingDialog({ open, onOpenChange, branding, onSaved }: BrandingDialogProps) {
  const logo = branding?.business_logo ?? ''
  const identity = {
    business_name: branding?.business_name ?? '',
    address: branding?.address ?? '',
    phone: branding?.phone ?? '',
    email: branding?.email ?? '',
    website: branding?.website ?? '',
    tax_number: branding?.tax_number ?? '',
  }

  const [selected, setSelected] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [cropPoint, setCropPoint] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState(identity)
  const [savingIdentity, setSavingIdentity] = useState(false)
  const [confirmRemoveLogo, setConfirmRemoveLogo] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const identityDirty = JSON.stringify(draft) !== JSON.stringify(identity)

  useEffect(() => {
    if (open) setDraft(identity)
    // Reset the form only when the dialog opens, not on every identity prop render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const cancelCrop = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelected(null)
    setPreviewUrl('')
    setArea(null)
    setCropPoint({ x: 0, y: 0 })
    setZoom(1)
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) cancelCrop()
    onOpenChange(next)
  }

  const openFile = (file: File | undefined) => {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('The logo must be a JPG, PNG or WebP image')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('The logo must be 2 MB or smaller')
      return
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelected(file)
    setPreviewUrl(URL.createObjectURL(file))
    setCropPoint({ x: 0, y: 0 })
    setZoom(1)
    setArea(null)
  }

  const saveLogo = () => {
    if (!selected || area === null) return
    setBusy(true)

    const body = new FormData()
    body.append('logo', selected)
    body.append('crop_x', String(Math.round(area.x)))
    body.append('crop_y', String(Math.round(area.y)))
    body.append('crop_width', String(Math.round(area.width)))
    body.append('crop_height', String(Math.round(area.height)))

    router.post('/company/branding/logo', body, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Logo cropped and saved')
        cancelCrop()
        onSaved()
      },
      onError: () => toast.error('The logo could not be saved'),
      onFinish: () => setBusy(false),
    })
  }

  const removeLogo = () => {
    router.delete('/company/branding/logo', {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Logo removed')
        onSaved()
      },
      onError: () => toast.error('The logo could not be removed'),
    })
  }

  const saveIdentity = () => {
    if (!draft.business_name.trim()) {
      toast.error('The business name is what every document is headed with')
      return
    }

    setSavingIdentity(true)
    router.put('/company/settings', { business: draft }, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Business identity saved')
        onSaved()
      },
      onError: () => toast.error('The identity could not be saved'),
      onFinish: () => setSavingIdentity(false),
    })
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Business branding</DialogTitle>
            <DialogDescription className="text-xs">
              The name, contact details and logo every document opens with. Per-document logo size and alignment live in each profile.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white">
              {logo
                ? <img src={logo} alt="Business logo" className="max-h-14 max-w-14 object-contain" />
                : <span className="px-1 text-center text-[10px] text-muted-foreground">No logo</span>}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{identity.business_name || 'Business branding'}</p>
              <p className="text-xs text-muted-foreground">
                A square crop prints cleanly at any logo width.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => openFile(event.target.files?.[0])}
              />
              <Button
                type="button"
                variant="outline"
                className="min-h-11 sm:min-h-0"
                onClick={() => fileInput.current?.click()}
              >
                {logo ? 'Replace logo' : 'Upload logo'}
              </Button>
              {logo && (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 text-red-600 hover:text-red-700 sm:min-h-0"
                  onClick={() => setConfirmRemoveLogo(true)}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <IdentityField label="Business name" value={draft.business_name} onChange={(value) => setDraft({ ...draft, business_name: value })} />
            <IdentityField label="Phone" value={draft.phone} onChange={(value) => setDraft({ ...draft, phone: value })} />
            <IdentityField label="Email" type="email" value={draft.email} onChange={(value) => setDraft({ ...draft, email: value })} />
            <IdentityField label="Address" value={draft.address} onChange={(value) => setDraft({ ...draft, address: value })} />
            <IdentityField label="Website" value={draft.website} onChange={(value) => setDraft({ ...draft, website: value })} />
            <IdentityField label="Tax / NTN number" value={draft.tax_number} onChange={(value) => setDraft({ ...draft, tax_number: value })} />
          </div>

          {identityDirty && (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 sm:min-h-0"
                onClick={() => setDraft(identity)}
              >
                Discard
              </Button>
              <Button
                type="button"
                className="min-h-11 sm:min-h-0"
                onClick={saveIdentity}
                disabled={savingIdentity}
              >
                {savingIdentity ? 'Saving…' : 'Save identity'}
              </Button>
            </div>
          )}

          {selected && (
            <div className="rounded-lg border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-medium">Position your logo</p>
                {area && (
                  <p className="text-[11px] text-muted-foreground">
                    {Math.round(area.width)} × {Math.round(area.height)} px
                  </p>
                )}
              </div>

              {/* react-easy-crop fills its parent with position: absolute — without
                  `relative` here it escapes and covers the buttons below it. */}
              <div className="relative h-56 overflow-hidden rounded-md bg-[repeating-conic-gradient(#f3f4f6_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px] sm:h-64">
                <Cropper
                  image={previewUrl}
                  crop={cropPoint}
                  zoom={zoom}
                  minZoom={0.5}
                  maxZoom={4}
                  onCropChange={setCropPoint}
                  onZoomChange={setZoom}
                  onCropComplete={(_, pixels) => setArea(pixels)}
                  showGrid
                />
              </div>

              <div className="mt-3 flex items-center gap-3">
                <ZoomOut className="size-4 shrink-0 text-muted-foreground" />
                <input
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.05}
                  value={zoom}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  className="flex-1 accent-teal-600"
                  aria-label="Zoom"
                />
                <ZoomIn className="size-4 shrink-0 text-muted-foreground" />
              </div>

              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="ghost" className="min-h-11 sm:min-h-0" onClick={cancelCrop}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="min-h-11 sm:min-h-0"
                  onClick={saveLogo}
                  disabled={busy || area === null}
                >
                  {busy ? 'Saving…' : 'Crop & save'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmRemoveLogo}
        title="Remove the logo?"
        description="Documents will open with the business name only. You can upload a new logo at any time."
        confirmLabel="Remove logo"
        onCancel={() => setConfirmRemoveLogo(false)}
        onConfirm={() => {
          setConfirmRemoveLogo(false)
          removeLogo()
        }}
      />
    </>
  )
}

function IdentityField({
  label, value, onChange, type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
      />
    </label>
  )
}
