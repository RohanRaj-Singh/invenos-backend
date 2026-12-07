import { router } from '@inertiajs/react'
import { ExternalLink, FileDown, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePermission } from '@/features/auth/PermissionGuard'
import type { DocumentContext } from '@/domain/printing/context'
import type { PrintProfileChoice } from './ProfileSelector'

interface WorkspaceOptionsProps {
  document: DocumentContext
  activeProfile?: PrintProfileChoice
  alternatePdf?: { url: string; label: string } | null
  onAlternatePdf?: () => void
}

const LAYOUT_LABELS: Record<string, string> = {
  classic: 'Classic',
  compact: 'Compact',
  thermal: 'Thermal receipt',
}

/**
 * Software-specific options, separated from the browser's printer dialog.
 *
 * Everything here is derived from the selected profile. Temporary overrides
 * are deliberately not offered: the PDF route has no draft-override contract,
 * so a toggle here would change the preview and the browser print but not the
 * downloaded document. Profile-level configuration stays in Printing Settings.
 */
export default function WorkspaceOptions({
  document, activeProfile, alternatePdf, onAlternatePdf,
}: WorkspaceOptionsProps) {
  const canEditProfile = usePermission('settings', 'view')
  const visibility = Object.values(document.config.visibility ?? {})
  const shown = visibility.filter(Boolean).length
  const layout = activeProfile?.layout_label ?? LAYOUT_LABELS[document.layout] ?? document.layout

  return (
    <div className="space-y-3">
      <section className="rounded-xl border p-3" aria-labelledby="workspace-document-options">
        <div className="flex items-center justify-between gap-2">
          <h2 id="workspace-document-options" className="text-sm font-medium">Document options</h2>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
            From profile
          </span>
        </div>

        <dl className="mt-2 space-y-1.5 text-xs">
          <OptionRow label="Paper" value={`${document.paper.label} · ${document.paper.kind === 'roll' ? 'roll' : 'sheet'}`} />
          <OptionRow label="Size" value={paperSize(document)} />
          <OptionRow label="Layout" value={layout} />
          <OptionRow label="Profile" value={activeProfile?.name ?? 'Built-in default'} />
          <OptionRow label="Fields" value={`${shown} of ${visibility.length} shown`} />
        </dl>

        <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
          These values belong to the selected profile. Changing them would change every document that uses it.
        </p>

        {canEditProfile && (
          <Button
            type="button"
            variant="link"
            className="mt-1 h-auto justify-start px-0 text-xs"
            onClick={() => router.visit('/company/settings/printing')}
          >
            Edit in Printing Settings <ExternalLink className="size-3" />
          </Button>
        )}

        {alternatePdf && onAlternatePdf && (
          <Button
            type="button"
            variant="outline"
            className="mt-2 min-h-11 w-full sm:min-h-0"
            onClick={onAlternatePdf}
          >
            <FileDown className="size-4" /> {alternatePdf.label}
          </Button>
        )}
      </section>

      <section className="rounded-xl border p-3" aria-labelledby="workspace-printer-options">
        <h2 id="workspace-printer-options" className="text-sm font-medium">Printer settings</h2>
        <div className="mt-1.5 flex gap-2 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          <p>
            Printer, copies, duplex, colour, paper tray and margins are handled by your browser's print dialog.
            Invenos prepares the document; the browser and operating system drive the hardware.
          </p>
        </div>
      </section>
    </div>
  )
}

function OptionRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{value}</dd>
    </div>
  )
}

function paperSize(document: DocumentContext): string {
  const width = millimetres(document.paper.widthMm)
  if (document.paper.heightMm === null) return `${width} mm wide`

  return `${width} × ${millimetres(document.paper.heightMm)} mm`
}

function millimetres(value: number): string {
  return String(Math.round(value * 10) / 10)
}
