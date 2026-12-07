import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Building2, Eye, Plus, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { type DocumentContext } from '@/domain/printing/context'
import type { PrintItem } from '@/features/printing/components/InvoiceItemsTable'
import { printItemsFor } from '@/features/printing/items'
import BrandingDialog from '@/features/printing/settings/BrandingDialog'
import ConfirmDialog from '@/features/printing/settings/ConfirmDialog'
import DocumentTypeTabs from '@/features/printing/settings/DocumentTypeTabs'
import { PreviewPanel, PreviewSheet, type PreviewState } from '@/features/printing/settings/PreviewPanel'
import ProfileEditor from '@/features/printing/settings/ProfileEditor'
import ProfileList from '@/features/printing/settings/ProfileList'
import { draftFor, flattenIntoParams, payload, type Dict, type Draft } from '@/features/printing/settings/types'

export default function PrintSettingsPage() {
  const { props } = usePage()
  const {
    documentTypes = {}, documentGroups = {}, layouts = {}, paperFormats = {},
    profiles = {}, branding = {}, limits = {},
  } = props as Record<string, Dict>

  const [activeType, setActiveType] = useState<string>('sale-invoice')
  const [editing, setEditing] = useState<Draft | null>(null)
  const [guided, setGuided] = useState(false)
  const [preview, setPreview] = useState<PreviewState | null>(null)
  const [previewReal, setPreviewReal] = useState(false)
  const [previewProfileId, setPreviewProfileId] = useState<number | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [brandingOpen, setBrandingOpen] = useState(false)
  const previewTimer = useRef<number | null>(null)
  const previewSeq = useRef(0)

  // The draft serialized as it was when the editor opened or last saved —
  // the dirty check compares against this.
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null)

  // The discard confirmation holds its action in a REF and opens via a
  // counter. Storing the function in state itself is a trap: React treats a
  // function passed to a setter as a functional updater and CALLS it on the
  // next render — the "discard" would run the moment the dialog opened.
  const [discardPrompt, setDiscardPrompt] = useState(0)
  const pendingDiscard = useRef<(() => void) | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Dict | null>(null)

  const types = useMemo<Dict[]>(
    () => Object.values(documentGroups as Record<string, Dict[]>).flatMap((group) => group),
    [documentGroups],
  )

  const type = (documentTypes[activeType] ?? types[0]) as Dict
  const typeProfiles = (profiles[activeType] ?? []) as Dict[]

  // Unsaved work is any draft whose payload differs from its opening snapshot.
  const dirty = editing !== null && savedSnapshot !== null && JSON.stringify(payload(editing)) !== savedSnapshot

  // Click handlers must never read a stale dirty value: the fill→click sequence
  // in an automated browser (and a fast typist) can race a render.
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty

  // Unsaved edits must survive neither a browser close nor an in-app link that
  // would leave the page, and the operator must be told before either happens.
  // Saves are non-GET visits and pass through untouched.
  useEffect(() => {
    if (!dirty) return

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  useEffect(() => {
    return router.on('before', (event) => {
      if (!dirtyRef.current) return
      const method = String(event.detail.visit.method ?? 'get').toLowerCase()
      if (method !== 'get') return
      if (!window.confirm('Discard unsaved print-profile changes?')) {
        event.preventDefault()
      }
    })
  }, [])

  /** Run an action that would discard unsaved edits, confirming first. */
  const guardDirty = (action: () => void) => {
    if (dirtyRef.current) {
      pendingDiscard.current = action
      setDiscardPrompt((n) => n + 1)
      return false
    }

    action()
    return true
  }

  const cancelDiscard = () => {
    pendingDiscard.current = null
    setDiscardPrompt(0)
  }

  const confirmDiscard = () => {
    const action = pendingDiscard.current
    pendingDiscard.current = null
    setDiscardPrompt(0)
    action?.()
  }

  const closeEditor = () => {
    setEditing(null)
    setSavedSnapshot(null)
    setGuided(false)
    // The pane always shows a document: closing the editor returns to the
    // active type's saved default rather than an empty frame.
    loadPreview(activeType, null, previewReal, previewProfileId)
  }

  const openEditor = (draft: Draft, guidedSetup = false) => {
    setEditing(draft)
    setSavedSnapshot(JSON.stringify(payload(draft)))
    setGuided(guidedSetup)
    setPreviewProfileId(draft.id)
    // Opening the editor is a preview request too: the pane must show the
    // profile being edited, not the previously selected saved profile.
    loadPreview(draft.document_type, draft, previewReal, draft.id)
  }

  const loadPreview = useCallback(async (documentType: string, draft: Draft | null, real: boolean, profileId: number | null = null) => {
    // The preview endpoint answers plain JSON, not an Inertia page — a router
    // partial reload would silently produce nothing, which is exactly why the
    // preview never appeared. Requests resolve out of order under rapid
    // toggling; only the newest response may paint.
    const seq = ++previewSeq.current
    setPreviewLoading(true)

    const params = new URLSearchParams()
    if (real) params.set('real', '1')
    const chosen = profileId ?? draft?.id ?? null
    if (chosen) params.set('profile_id', String(chosen))

    if (draft) {
      // The preview endpoint reads the configuration groups directly under
      // `config`, and the profile's paper/layout at the top level. The save
      // endpoint takes the whole payload, which is why the two shapes differ:
      // flattening `payload(draft)` wholesale would nest them one level too
      // deep and the server would silently ignore every unsaved edit.
      const body = payload(draft)
      flattenIntoParams(body.config, 'config', params)
      params.set('layout', body.layout)
      params.set('paper_format', body.paper_format)
      if (body.custom_width_mm !== null) params.set('custom_width_mm', String(body.custom_width_mm))
      if (body.custom_height_mm !== null) params.set('custom_height_mm', String(body.custom_height_mm))
    }

    try {
      const response = await fetch(`/company/settings/printing/preview/${documentType}?${params}`, {
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      })

      if (!response.ok) {
        throw new Error(`preview failed: ${response.status}`)
      }

      const body = (await response.json()) as {
        document: DocumentContext
        sample?: Dict
        transaction?: Dict | null
        real_available?: boolean
      }

      if (seq !== previewSeq.current) return

      // "Latest real" with no records of that type falls back to the sample
      // payload and is flagged, so the badge never calls an empty frame an
      // actual document. The endpoint wraps a real record as {data, label}.
      const realAvailable = body.transaction != null
      const realRecord = body.transaction
        ? { ...(body.transaction.data ?? {}), label: body.transaction.label }
        : null

      setPreview({
        document: body.document,
        sample: (realRecord ?? body.sample ?? {}) as Dict,
        real: real && realAvailable,
        realAvailable,
        realLabel: body.transaction?.label,
      })
    } catch {
      if (seq === previewSeq.current) toast.error('Could not render the preview')
    } finally {
      if (seq === previewSeq.current) setPreviewLoading(false)
    }
  }, [])

  // A preview is on the page at all times: it loads for the active document
  // type on entry. Profile changes, draft edits and the sample/real switch are
  // explicit requests below, so they cannot race this effect.
  useEffect(() => {
    loadPreview(activeType, editing, previewReal, previewProfileId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeType])

  // The preview tracks the draft as it is edited: a toggle shows its effect
  // without a save-and-reload loop. Debounced because every keystroke in a
  // text field would otherwise re-resolve the whole document server-side.
  const refreshPreview = useCallback((documentType: string, draft: Draft | null, real: boolean) => {
    if (previewTimer.current !== null) window.clearTimeout(previewTimer.current)
    previewTimer.current = window.setTimeout(() => loadPreview(documentType, draft, real), 350)
  }, [loadPreview])

  useEffect(() => () => {
    if (previewTimer.current !== null) window.clearTimeout(previewTimer.current)
  }, [])

  const reloadPreview = () => {
    const documentType = editing?.document_type ?? activeType
    const draft = editing
    const profileId = editing ? editing.id : previewProfileId
    loadPreview(documentType, draft, previewReal, profileId)
  }

  const changeType = (id: string) => {
    setActiveType(id)
    setEditing(null)
    setSavedSnapshot(null)
    setGuided(false)
    setPreviewOpen(false)
    setPreview(null)
  }

  const selectType = (id: string) => {
    if (id === activeType) return true
    return guardDirty(() => changeType(id))
  }

  const openNewProfile = () => {
    guardDirty(() => openEditor(draftFor(type), true))
  }

  const changeReal = (real: boolean) => {
    setPreviewReal(real)
    const documentType = editing?.document_type ?? activeType
    const draft = editing
    const profileId = editing ? editing.id : previewProfileId
    loadPreview(documentType, draft, real, profileId)
  }

  const changeProfile = (id: number) => {
    setPreviewProfileId(id)
    loadPreview(activeType, null, previewReal, id)
  }

  const previewProfile = (profile: Dict) => {
    setPreviewProfileId(profile.id)
    setPreviewReal(false)
    loadPreview(activeType, null, false, profile.id)

    if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches) {
      setPreviewOpen(true)
    }
  }

  const openPreviewSheet = () => {
    const documentType = editing?.document_type ?? activeType
    const draft = editing
    const profileId = editing ? editing.id : previewProfileId
    loadPreview(documentType, draft, previewReal, profileId)
    setPreviewOpen(true)
  }

  const save = (draft: Draft) => {
    if (!draft.name.trim()) {
      toast.error('Give the profile a name')
      return
    }

    const body = payload(draft)
    const url = draft.id
      ? `/company/settings/printing/profiles/${draft.id}`
      : '/company/settings/printing/profiles'

    router[draft.id ? 'put' : 'post'](url, body, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success(draft.id ? 'Profile updated' : 'Profile created')
        setEditing(null)
        setSavedSnapshot(null)
        setGuided(false)
        loadPreview(activeType, null, previewReal, previewProfileId)
      },
      onError: (errors) => {
        const first = Object.values(errors as Record<string, string>)[0]
        toast.error(typeof first === 'string' ? first : 'The profile could not be saved')
      },
    })
  }

  const remove = (profile: Dict) => {
    setDeleteTarget(profile)
  }

  const duplicate = (profile: Dict) => {
    router.post(`/company/settings/printing/profiles/${profile.id}/duplicate`, {}, {
      preserveScroll: true,
      onSuccess: () => toast.success('Profile duplicated'),
    })
  }

  const makeDefault = (profile: Dict) => {
    router.post(`/company/settings/printing/profiles/${profile.id}/default`, {}, {
      preserveScroll: true,
      onSuccess: () => {
        setPreviewProfileId(profile.id)
        loadPreview(activeType, null, previewReal, profile.id)
      },
    })
  }

  const previewItems = useMemo<PrintItem[]>(
    () => printItemsFor(
      preview?.document.document_type ?? '',
      (preview?.sample.items ?? []) as Dict[],
    ),
    [preview],
  )

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 pb-24 sm:p-6 sm:pb-24 md:pb-8 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600/20 to-teal-600/5">
            <Printer className="size-5 text-teal-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Printing &amp; Documents</h1>
            <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
              Profiles control how each document type prints. Pick a type, then create or edit its paper, fields and messages.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button className="min-h-11 sm:min-h-0" onClick={openNewProfile}>
            <Plus className="size-4" /> New profile
          </Button>
          <Button
            variant="outline"
            className="min-h-11 sm:min-h-0"
            onClick={() => setBrandingOpen(true)}
          >
            <Building2 className="size-4" /> Business branding
          </Button>
          {!editing && (
            <Button
              variant="outline"
              className="min-h-11 sm:min-h-0 lg:hidden"
              onClick={openPreviewSheet}
            >
              <Eye className="size-4" /> Preview
            </Button>
          )}
        </div>
      </header>

      <div className="sticky top-0 z-20 -mx-4 border-b bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <DocumentTypeTabs
          types={types}
          profiles={profiles as Record<string, Dict[]>}
          activeType={activeType}
          onSelect={selectType}
        />
      </div>

      <div
        id="printing-workspace"
        role="tabpanel"
        aria-labelledby={`doc-type-${activeType}`}
        className="grid gap-6 lg:grid-cols-2 lg:items-start xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)]"
      >
        <div className="min-w-0">
          {editing ? (
            <ProfileEditor
              draft={editing}
              setDraft={(next) => {
                setEditing(next)
                refreshPreview(next.document_type, next, previewReal)
              }}
              type={type}
              layouts={layouts}
              paperFormats={paperFormats}
              limits={limits}
              dirty={dirty}
              guided={guided}
              onGuidedChange={setGuided}
              onSave={() => save(editing)}
              onDiscard={() => guardDirty(closeEditor)}
              onOpenPreview={openPreviewSheet}
              onBack={() => guardDirty(closeEditor)}
            />
          ) : (
            <ProfileList
              type={type}
              profiles={typeProfiles}
              layouts={layouts}
              paperFormats={paperFormats}
              onNew={() => openEditor(draftFor(type), true)}
              onEdit={(profile) => openEditor(draftFor(type, profile))}
              onPreview={previewProfile}
              onDuplicate={duplicate}
              onSetDefault={makeDefault}
              onDelete={remove}
            />
          )}
        </div>

        <div className="hidden min-w-0 lg:sticky lg:top-24 lg:block">
          <PreviewPanel
            preview={preview}
            items={previewItems}
            previewLoading={previewLoading}
            previewReal={previewReal}
            previewProfileId={previewProfileId}
            profiles={typeProfiles}
            editingName={editing?.name ?? null}
            activeTypeLabel={type?.label ?? 'documents'}
            onRealChange={changeReal}
            onProfileChange={changeProfile}
          />
        </div>
      </div>

      <PreviewSheet
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        preview={preview}
        items={previewItems}
        previewLoading={previewLoading}
        previewReal={previewReal}
        previewProfileId={previewProfileId}
        profiles={typeProfiles}
        editingName={editing?.name ?? null}
        activeTypeLabel={type?.label ?? 'documents'}
        onRealChange={changeReal}
        onProfileChange={changeProfile}
      />

      <BrandingDialog
        open={brandingOpen}
        onOpenChange={setBrandingOpen}
        branding={branding}
        onSaved={reloadPreview}
      />

      {/* Discard confirmation: unsaved profile edits are real work. */}
      <Dialog open={discardPrompt > 0} onOpenChange={(value) => { if (!value) cancelDiscard() }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Discard unsaved changes?</DialogTitle>
            <DialogDescription className="text-xs">
              The profile you were editing has changes that have not been saved.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" className="min-h-11 sm:min-h-0" onClick={cancelDiscard}>
              Keep editing
            </Button>
            <Button variant="destructive" className="min-h-11 sm:min-h-0" onClick={confirmDiscard}>
              Discard changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? `Delete “${deleteTarget.name}”?` : 'Delete profile?'}
        description="Documents already printed keep their look; this profile stops being available for new prints."
        confirmLabel="Delete profile"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget
          setDeleteTarget(null)
          if (!target) return

          router.delete(`/company/settings/printing/profiles/${target.id}`, {
            preserveScroll: true,
            onSuccess: () => {
              setPreviewProfileId(null)
              loadPreview(activeType, null, previewReal, null)
            },
          })
        }}
      />
    </div>
  )
}
