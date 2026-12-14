import { useState, type ReactNode } from 'react'
import { router, usePage } from '@inertiajs/react'
import {
  ArrowLeft, FileDown, Maximize2, Printer, Share2, X, ZoomIn, ZoomOut,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { shareInvoice } from '@/lib/share-invoice'
import { isPrintPage } from '@/layouts/print-pages'
import type { DocumentContext } from '@/domain/printing/context'
import ProfileSelector, { type PrintProfileChoice } from './ProfileSelector'
import ScaledPaper from './ScaledPaper'
import WorkspaceOptions from './WorkspaceOptions'

export interface PrintWorkspaceProps {
  document: DocumentContext
  title: string
  documentNumber: string
  partyName?: string
  date?: string | null
  status?: string | null
  total?: number
  outstanding?: number
  profiles: PrintProfileChoice[]
  profileSwitchUrl: string
  /** Extra query state (for example the selected ids on a batch surface). */
  profileSwitchParams?: Record<string, string | number | Array<string | number>>
  pdfUrl?: string
  pdfFilename?: string
  whatsappNumber?: string | null
  alternatePdf?: { url: string; label: string } | null
  backUrl: string
  /** Print button text; a batch uses "Print all" when it prints the whole PDF. */
  printLabel?: string
  /** Overrides for surfaces whose document is built as a blob, such as bulk PDF. */
  actions?: {
    onPrint?: () => void
    onDownload?: () => void
    onShare?: () => void
    sharing?: boolean
  }
  /** A compact list of the documents in a batch, shown beside the preview. */
  batch?: {
    count: number
    previewLabel?: string
    documents: { id: number; label: string; meta?: string; total?: number }[]
  }
  children: ReactNode
}

/**
 * The shared print surface.
 *
 * Every document type mounts this: a compact header, profile choice, the real
 * paper preview, the document-derived options and the actions. Profile choice
 * is a view state carried in the URL; it never writes the company default.
 */
export default function PrintWorkspace({
  document, title, documentNumber, partyName, date, status, total, outstanding,
  profiles, profileSwitchUrl, profileSwitchParams, pdfUrl, pdfFilename, whatsappNumber,
  alternatePdf, backUrl, printLabel, actions, batch, children,
}: PrintWorkspaceProps) {
  const { component } = usePage()
  const bare = isPrintPage(component)
  const [zoom, setZoom] = useState(1)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [sharing, setSharing] = useState(false)

  const activeProfile = profiles.find((profile) => profile.id === document.profile_id)
    ?? profiles.find((profile) => profile.is_default)
    ?? profiles[0]

  const withProfile = (url: string): string => {
    if (!document.profile_id) return url

    const [path, query = ''] = url.split('?')
    const params = new URLSearchParams(query)
    params.set('profile_id', String(document.profile_id))
    return `${path}?${params.toString()}`
  }

  const pdfHref = pdfUrl ? withProfile(pdfUrl) : null
  const alternateHref = alternatePdf ? withProfile(alternatePdf.url) : null

  const changeProfile = (id: number) => {
    router.get(profileSwitchUrl, { ...profileSwitchParams, profile_id: id }, { preserveScroll: true })
  }

  const openDocument = (url: string) => {
    if (!window.open(url, '_blank', 'noopener')) {
      toast.error('Your browser blocked the document — allow popups for this site and try again.')
    }
  }

  const shareMessage = [
    `*${title}*`,
    '',
    documentNumber,
    partyName ? partyName : null,
    total !== undefined ? `Total: ${formatCurrency(total)}` : null,
    outstanding && outstanding > 0 ? `Outstanding: ${formatCurrency(outstanding)}` : null,
  ].filter(Boolean).join('\n')

  const sharePdf = async () => {
    if (!pdfHref || sharing) return
    setSharing(true)

    try {
      await shareInvoice({
        pdfUrl: pdfHref,
        filename: pdfFilename ?? `${documentNumber}.pdf`,
        message: shareMessage,
        whatsappNumber,
      })
    } catch {
      toast.error('Could not share the document')
    } finally {
      setSharing(false)
    }
  }

  const activeSharing = actions?.sharing ?? sharing
  const print = actions?.onPrint ?? (() => window.print())
  const download = actions?.onDownload ?? (pdfHref ? () => openDocument(pdfHref) : undefined)
  const share = actions?.onShare ?? (pdfHref ? sharePdf : undefined)
  const previewName = batch
    ? `Previewing ${batch.previewLabel ?? batch.documents[0]?.label ?? 'first document'}`
    : (partyName || 'Document')

  return (
    <div className="print-page mx-auto max-w-[1500px] p-3 pb-40 sm:p-5 sm:pb-40 md:pb-8 lg:p-6">
      <header className="no-print sticky top-0 z-30 -mx-3 border-b bg-background/95 px-3 backdrop-blur sm:-mx-5 sm:px-5 lg:-mx-6 lg:px-6">
        <div className="flex min-h-14 items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-touch"
            aria-label="Back to document"
            onClick={() => router.visit(backUrl)}
          >
            <ArrowLeft className="size-4" />
          </Button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{title}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {documentNumber}{partyName ? ` · ${partyName}` : ''}
            </p>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            {download && (
              <Button variant="outline" onClick={download}>
                <FileDown className="size-4" /> PDF
              </Button>
            )}
            {share && (
              <Button variant="outline" onClick={share} disabled={activeSharing}>
                <Share2 className="size-4" /> {activeSharing ? 'Sharing…' : 'Share'}
              </Button>
            )}
            <Button onClick={print}>
              <Printer className="size-4" /> {printLabel ?? 'Print'}
            </Button>
          </div>
        </div>
      </header>

      <section className="no-print mt-3 rounded-xl border p-3 sm:p-4" aria-label="Document summary">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                {title}
              </span>
              <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                {documentNumber}
              </span>
              {status && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium capitalize text-muted-foreground">
                  {status}
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-lg font-semibold">{previewName}</p>
            <p className="text-xs text-muted-foreground">{date ? formatDate(date) : ' '}</p>
          </div>

          {total !== undefined && (
            <div className="text-right">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Total</p>
              <p className="text-base font-semibold tabular-nums">{formatCurrency(total)}</p>
              {outstanding !== undefined && outstanding > 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  {formatCurrency(outstanding)} outstanding
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="print-workspace-grid mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="print-workspace-main min-w-0 space-y-3">
          <div className="no-print lg:hidden">
            <ProfileSelector
              profiles={profiles}
              activeProfileId={document.profile_id}
              onChange={changeProfile}
            />
          </div>

          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Preview</span>
              <span className="rounded bg-muted px-1.5 py-0.5">{document.paper.label}</span>
              <span className="rounded bg-muted px-1.5 py-0.5">{activeProfile?.layout_label ?? document.layout}</span>
            </div>

            <div className="flex items-center gap-1">
              <ZoomControls zoom={zoom} setZoom={setZoom} />
              <Button
                type="button"
                variant="outline"
                size="icon-touch"
                className="ml-1 hidden sm:size-8 md:inline-flex lg:hidden"
                aria-label="Full-screen preview"
                onClick={() => setPreviewOpen(true)}
              >
                <Maximize2 className="size-4" />
              </Button>
            </div>
          </div>

          <div className="print-preview-scroll overflow-auto rounded-xl border bg-muted/40 p-3 sm:p-4">
            <ScaledPaper paperWidthMm={document.paper.widthMm} zoom={zoom}>
              {children}
            </ScaledPaper>
          </div>
        </div>

        <aside className="no-print min-w-0 space-y-3">
          {batch && <BatchSummary batch={batch} />}

          <div className="hidden lg:block">
            <ProfileSelector
              profiles={profiles}
              activeProfileId={document.profile_id}
              onChange={changeProfile}
            />
          </div>

          <WorkspaceOptions
            document={document}
            activeProfile={activeProfile}
            alternatePdf={alternatePdf}
            onAlternatePdf={alternateHref ? () => openDocument(alternateHref) : undefined}
          />
        </aside>
      </div>

      <div
        className={cn(
          'no-print fixed inset-x-0 z-30 border-t bg-background/95 px-3 pt-2 backdrop-blur md:hidden',
          // A bare print page has no BottomNav, so the bar owns the bottom
          // edge and the home-indicator inset. Inside the shell the nav owns
          // both, and the bar stacks directly above it.
          bare
            ? 'bottom-0 pb-[calc(0.5rem+var(--safe-bottom))]'
            : 'bottom-[calc(4rem+var(--safe-bottom))] pb-2',
        )}
      >
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <Button className="min-h-11 flex-1" onClick={print}>
            <Printer className="size-4" /> {printLabel ?? 'Print'}
          </Button>
          {download && (
            <Button
              variant="outline"
              size="icon-touch"
              aria-label="Download PDF"
              onClick={download}
            >
              <FileDown className="size-4" />
            </Button>
          )}
          {share && (
            <Button
              variant="outline"
              size="icon-touch"
              aria-label="Share"
              onClick={share}
              disabled={activeSharing}
            >
              <Share2 className="size-4" />
            </Button>
          )}
          <Button
            variant="outline"
            size="icon-touch"
            aria-label="Full-screen preview"
            onClick={() => setPreviewOpen(true)}
          >
            <Maximize2 className="size-4" />
          </Button>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent
          showCloseButton={false}
          className="no-print inset-0 top-0 left-0 flex h-[100dvh] max-h-[100dvh] w-auto max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none"
        >
          <DialogHeader className="flex shrink-0 flex-row items-center justify-between gap-3 border-b px-4 py-3">
            <div>
              <DialogTitle className="text-base">Document preview</DialogTitle>
              <DialogDescription className="text-xs">
                {document.paper.label} · {activeProfile?.layout_label ?? document.layout}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-1">
              <ZoomControls zoom={zoom} setZoom={setZoom} />
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                aria-label="Close preview"
                onClick={() => setPreviewOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-auto p-3">
            <ScaledPaper paperWidthMm={document.paper.widthMm} zoom={zoom}>
              {children}
            </ScaledPaper>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function BatchSummary({ batch }: { batch: NonNullable<PrintWorkspaceProps['batch']> }) {
  return (
    <section className="rounded-xl border p-3" aria-labelledby="batch-summary-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="batch-summary-title" className="text-sm font-medium">
          {batch.count} document{batch.count === 1 ? '' : 's'}
        </h2>
        {batch.previewLabel && (
          <span className="truncate text-[10px] text-muted-foreground">Previewing {batch.previewLabel}</span>
        )}
      </div>
      <ul className="mt-1.5 max-h-52 space-y-1 overflow-auto text-xs">
        {batch.documents.map((doc) => (
          <li key={doc.id} className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate">{doc.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {doc.total !== undefined ? formatCurrency(doc.total) : ''}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ZoomControls({ zoom, setZoom }: { zoom: number; setZoom: (next: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-md border">
      <Button
        type="button"
        variant="ghost"
        size="icon-touch"
        className="rounded-r-none sm:size-8"
        aria-label="Zoom out"
        disabled={zoom <= 0.5}
        onClick={() => setZoom(Math.max(0.5, Math.round((zoom - 0.1) * 10) / 10))}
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
        onClick={() => setZoom(Math.min(2, Math.round((zoom + 0.1) * 10) / 10))}
      >
        <ZoomIn className="size-4" />
      </Button>
    </div>
  )
}
