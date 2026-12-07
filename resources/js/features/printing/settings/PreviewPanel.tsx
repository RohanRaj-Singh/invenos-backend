import { useEffect, useMemo, useRef, useState } from 'react'
import { FileText, Loader2, TriangleAlert, X, ZoomIn, ZoomOut } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import DocumentBody, { variantForDocument } from '@/features/printing/components/DocumentBody'
import type { PrintItem } from '@/features/printing/components/InvoiceItemsTable'
import type { DocumentContext } from '@/domain/printing/context'
import type { Dict } from './types'

export interface PreviewState {
  document: DocumentContext
  sample: Dict
  real: boolean
  realAvailable: boolean
  realLabel?: string
}

interface PreviewPanelProps {
  preview: PreviewState | null
  items: PrintItem[]
  previewLoading: boolean
  previewReal: boolean
  previewProfileId: number | null
  profiles: Dict[]
  editingName?: string | null
  activeTypeLabel: string
  onRealChange: (real: boolean) => void
  onProfileChange: (id: number) => void
  fullScreen?: boolean
  className?: string
}

export function PreviewPanel({
  preview, items, previewLoading, previewReal, previewProfileId, profiles,
  editingName, activeTypeLabel, onRealChange, onProfileChange, fullScreen = false, className,
}: PreviewPanelProps) {
  const [zoom, setZoom] = useState(1)

  useEffect(() => {
    setZoom(1)
  }, [preview?.document.document_type])

  const selectedProfileId = previewProfileId
    ?? profiles.find((profile) => profile.is_default)?.id
    ?? profiles[0]?.id

  return (
    <div className={cn('overflow-hidden rounded-xl border', fullScreen && 'flex h-full flex-col', className)}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <div aria-live="polite">
          {preview?.real ? (
            <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-2 py-1 text-emerald-800">
              <FileText className="size-3.5" />
              <p className="text-xs font-medium">
                Actual document{preview.realLabel ? ` · ${preview.realLabel}` : ''}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-md bg-amber-50 px-2 py-1 text-amber-900">
              <TriangleAlert className="size-3.5" />
              <p className="text-xs font-medium">
                Sample data — not a real transaction
                {previewReal && preview && !preview.realAvailable && ` · no ${activeTypeLabel} recorded yet`}
              </p>
            </div>
          )}
        </div>

        {previewLoading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}

        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          {editingName ? (
            <span className="max-w-[14rem] truncate text-xs text-muted-foreground">
              Editing: {editingName || 'Untitled profile'}
            </span>
          ) : profiles.length > 0 ? (
            <select
              value={selectedProfileId}
              onChange={(event) => onProfileChange(Number(event.target.value))}
              className="min-h-11 max-w-[12rem] rounded-md border bg-background px-2 text-xs sm:min-h-0"
              aria-label="Profile to preview"
            >
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}{profile.is_default ? ' (default)' : ''}
                </option>
              ))}
            </select>
          ) : null}

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant={previewReal ? 'outline' : 'secondary'}
              size="sm"
              className="min-h-11 sm:min-h-0"
              onClick={() => onRealChange(false)}
            >
              Sample
            </Button>
            <Button
              type="button"
              variant={previewReal ? 'secondary' : 'outline'}
              size="sm"
              className="min-h-11 sm:min-h-0"
              aria-label="Latest real document"
              onClick={() => onRealChange(true)}
            >
              Latest
            </Button>
          </div>

          <div className="inline-flex items-center rounded-md border">
            <Button
              type="button"
              variant="ghost"
              size="icon-touch"
              className="rounded-r-none sm:size-8"
              aria-label="Zoom out"
              disabled={zoom <= 0.5}
              onClick={() => setZoom((value) => Math.max(0.5, Math.round((value - 0.1) * 10) / 10))}
            >
              <ZoomOut className="size-4" />
            </Button>
            <button
              type="button"
              className="min-h-11 border-x px-2 text-xs tabular-nums text-muted-foreground hover:text-foreground sm:min-h-8"
              aria-label="Reset zoom"
              onClick={() => setZoom(1)}
            >
              {Math.round(zoom * 100)}%
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon-touch"
              className="rounded-l-none sm:size-8"
              aria-label="Zoom in"
              disabled={zoom >= 2}
              onClick={() => setZoom((value) => Math.min(2, Math.round((value + 0.1) * 10) / 10))}
            >
              <ZoomIn className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      <div
        className={cn(
          'overflow-auto bg-muted/40 p-4 sm:p-6',
          fullScreen ? 'min-h-0 flex-1' : 'max-h-[calc(100vh-14rem)]',
        )}
      >
        {preview ? (
          <PreviewDocument
            document={preview.document}
            sample={preview.sample}
            items={items}
            zoom={zoom}
          />
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center gap-2 text-center">
            {previewLoading ? (
              <>
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Rendering preview…</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Preview unavailable</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function PreviewSheet({
  open, onOpenChange, ...panelProps
}: PreviewPanelProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="inset-0 top-0 left-0 flex h-[100dvh] max-h-[100dvh] w-auto max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none"
      >
        <DialogHeader className="flex shrink-0 flex-row items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <DialogTitle className="text-base">Document preview</DialogTitle>
            <DialogDescription className="text-xs">
              Sample data or your latest document, at the profile's real paper size.
            </DialogDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-touch"
            aria-label="Close preview"
            onClick={() => onOpenChange(false)}
          >
            <X className="size-4" />
          </Button>
        </DialogHeader>

        <div className="min-h-0 flex-1 p-3 sm:p-4">
          <PreviewPanel {...panelProps} fullScreen />
        </div>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The preview paper.
 *
 * Drawn at the profile's real width in millimetres. Sheet paper shows page
 * break guides every page height, because a sheet document spans pages; a roll
 * shows none, because a roll is one continuous page — the same reason the PDF
 * engine grows thermal pages instead of paginating them.
 */
function PreviewDocument({
  document: ctx, sample, items, zoom,
}: {
  document: DocumentContext
  sample: Dict
  items: PrintItem[]
  zoom: number
}) {
  const isRoll = ctx.paper.kind === 'roll'
  const pageHeightMm = ctx.paper.heightMm ?? 0

  // Guides are decorative and must not print.
  const guideStyle = useMemo(() => ({
    __html: isRoll || pageHeightMm === 0
      ? ''
      : `.preview-page-guide { border-bottom: 1px dashed #a8a29e; position: relative; }
         .preview-page-guide span { position: absolute; right: 2mm; top: -8px; font-size: 8px; color: #a8a29e; }`,
  }), [isRoll, pageHeightMm])

  const guideCount = !isRoll && pageHeightMm > 0 ? Math.max(1, Math.ceil(1400 / pageHeightMm)) : 0

  // True-proportion preview: the paper renders at its real millimetre width
  // and is scaled visually when the viewport is narrower. The content never
  // reflows — a scaled A4 breaks its lines exactly where the print breaks
  // them, which is the whole point of the preview.
  const frameRef = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const [frameWidth, setFrameWidth] = useState(0)
  const [paperHeight, setPaperHeight] = useState(0)

  useEffect(() => {
    if (!frameRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setFrameWidth(entry.contentRect.width)
    })
    observer.observe(frameRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!paperRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setPaperHeight(entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height)
    })
    observer.observe(paperRef.current)
    return () => observer.disconnect()
  }, [])

  const MM_TO_PX = 96 / 25.4
  const paperPx = ctx.paper.widthMm * MM_TO_PX
  const baseScale = frameWidth > 0 ? Math.min(1, frameWidth / paperPx) : 1
  const scale = baseScale * zoom

  return (
    <div ref={frameRef} className="w-full">
      <style dangerouslySetInnerHTML={{ __html: guideStyle }} />
      {/* Scaled frame: outer box takes the scaled footprint so layout flow is
          correct; inner paper keeps true mm dimensions under the transform. */}
      <div
        className="mx-auto"
        style={{ width: paperPx * scale, height: paperHeight > 0 ? paperHeight * scale : undefined }}
      >
        <div
          ref={paperRef}
          className={`print-paper ${isRoll ? 'paper-roll paper-thermal border-x border-dashed' : ''} bg-white shadow-sm print:shadow-none origin-top-left`}
          style={{ width: `${ctx.paper.widthMm}mm`, transform: `scale(${scale})` }}
        >
          <DocumentBody document={ctx} transaction={sample} items={items} variant={variantForDocument(ctx)} />
        </div>
      </div>

      {guideCount > 1 && (
        <div className="mt-2" style={{ width: paperPx * scale, margin: '0 auto' }}>
          {Array.from({ length: guideCount - 1 }).map((_, i) => (
            <div
              key={i}
              className="preview-page-guide"
              style={{ height: pageHeightMm * MM_TO_PX * scale }}
            >
              <span>page {i + 2}</span>
            </div>
          ))}
        </div>
      )}
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        {scale !== 1
          ? `Shown at ${Math.round(scale * 100)}% — paper is ${ctx.paper.widthMm} mm wide and breaks exactly as printed.`
          : `Paper is ${ctx.paper.widthMm} mm wide and breaks exactly as printed.`}
        {ctx.config.visibility.show_print_date && ' The print date appears only on paper.'}
      </p>
    </div>
  )
}
