import { useCallback, useEffect, useState } from 'react'
import { Printer, Share2, ChevronDown, ExternalLink, Loader2, FileDown, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { shareInvoice } from '@/lib/share-invoice'
import { whatsappUrl } from '@/lib/whatsapp'

interface DocumentActionsProps {
  title: string
  invoiceNumber: string
  partyName: string
  total: number
  outstanding: number
  currency?: string
  pdfUrl?: string
  /** Backend-normalized WhatsApp destination for the document's party. */
  whatsappNumber?: string | null
  /** A second document shape for the same transaction, e.g. a counter receipt. */
  alternatePdfUrl?: string
  alternateLabel?: string
  /**
   * The company's profiles for this document type. Switching one asks the
   * parent to reload with `?profile_id=`, so the server re-resolves the whole
   * document — the browser never reshapes it.
   */
  profiles?: { id: number; name: string; is_default: boolean }[]
  activeProfileId?: number | null
  onProfileChange?: (profileId: number) => void
}

/** Toolbar above the invoice paper — profile, Print button + Share dropdown */
export default function DocumentActions({
  title, invoiceNumber, partyName, total, outstanding, currency = 'Rs.', pdfUrl, whatsappNumber,
  alternatePdfUrl, alternateLabel, profiles, activeProfileId, onProfileChange,
}: DocumentActionsProps) {
  const [shareOpen, setShareOpen] = useState(false)
  const [sharing, setSharing] = useState(false)
  // Cleared when the resolved context arrives (activeProfileId updates), with
  // a timeout so a failed navigation cannot leave the selector disabled.
  const [switchingTo, setSwitchingTo] = useState<number | null>(null)

  useEffect(() => {
    if (switchingTo === null) return
    if (activeProfileId === switchingTo) { setSwitchingTo(null); return }
    const timer = window.setTimeout(() => setSwitchingTo(null), 4000)
    return () => window.clearTimeout(timer)
  }, [activeProfileId, switchingTo])

  const whatsappMessage =
    `*${title}*\n\n` +
    `Invoice: ${invoiceNumber}\n` +
    `Party: ${partyName}\n` +
    `Total: ${currency} ${total.toLocaleString()}` +
    (outstanding > 0 ? `\nOutstanding: ${currency} ${outstanding.toLocaleString()}` : '') +
    `\n\nThank you for your business.`

  const share = useCallback(async () => {
    if (sharing) return

    // Documents without a generated PDF (purchase bills, payment receipts) keep
    // their original behaviour: send the prefilled message only.
    if (!pdfUrl) {
      window.open(whatsappUrl(whatsappNumber, whatsappMessage), '_blank', 'noopener')
      setShareOpen(false)
      return
    }

    setSharing(true)
    setShareOpen(false)
    try {
      await shareInvoice({
        pdfUrl,
        filename: `${invoiceNumber}.pdf`,
        message: whatsappMessage,
        whatsappNumber,
      })
    } finally {
      setSharing(false)
    }
  }, [pdfUrl, sharing, invoiceNumber, whatsappNumber, whatsappMessage])

  const shareActions = [
    {
      label: pdfUrl ? 'Share Invoice' : 'Send on WhatsApp',
      icon: Share2,
      primary: true,
      onClick: share,
    },
    {
      label: 'Copy Link',
      icon: ExternalLink,
      onClick: () => {
        navigator.clipboard.writeText(window.location.href)
        toast.success('Link copied to clipboard')
        setShareOpen(false)
      },
    },
    {
      label: 'Download PDF',
      icon: FileDown,
      disabled: !pdfUrl,
      onClick: () => {
        if (!pdfUrl) {
          toast.info('PDF export is not available for this document')
        } else if (!window.open(pdfUrl, '_blank', 'noopener')) {
          // A blocked popup must not swallow the action silently.
          toast.error('Your browser blocked the download — allow popups for this site and try again.')
        }
        setShareOpen(false)
      },
    },
    ...(alternatePdfUrl ? [{
      label: alternateLabel || 'Download Receipt',
      icon: FileDown,
      onClick: () => {
        if (!window.open(alternatePdfUrl, '_blank', 'noopener')) {
          toast.error('Your browser blocked the download — allow popups for this site and try again.')
        }
        setShareOpen(false)
      },
    }] : []),
  ]

  return (
    <div className="no-print sticky top-0 z-30 bg-white border-b border-gray-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
      <Button variant="ghost" size="sm" onClick={() => window.history.back()} className="gap-1.5 text-gray-600 hover:text-gray-900">
        <X className="size-4" />
        <span>Close</span>
      </Button>

      <div className="flex items-center gap-2">
        {/* Profile transparency: with multiple profiles the user picks here and
            the server re-renders; with exactly one, its name is still shown so
            the user can always answer "which profile produced this?". */}
        {profiles && profiles.length > 1 && onProfileChange && (
          <select
            value={switchingTo ?? activeProfileId ?? profiles.find((p) => p.is_default)?.id ?? profiles[0]?.id}
            onChange={(e) => { setSwitchingTo(Number(e.target.value)); onProfileChange(Number(e.target.value)) }}
            disabled={switchingTo !== null}
            className="h-9 max-w-[9rem] sm:max-w-none rounded-md border border-gray-300 bg-white px-2 text-sm text-gray-700 truncate"
            title="Print profile"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}{p.is_default ? ' (default)' : ''}
              </option>
            ))}
          </select>
        )}
        {profiles && profiles.length === 1 && (
          <span
            className="inline-flex min-w-0 items-center h-9 px-2.5 rounded-md bg-gray-50 border border-gray-200 text-xs text-gray-600 max-w-[9rem] sm:max-w-[14rem] truncate"
            title="Print profile in use"
          >
            Profile: {profiles[0].name}
          </span>
        )}

        {/* Print */}
        <Button onClick={() => window.print()} className="gap-2 shadow-sm">
          <Printer className="size-4" />
          <span>Print</span>
        </Button>

        {/* Share dropdown */}
        <div className="relative">
          <Button
            variant="outline"
            onClick={() => setShareOpen(!shareOpen)}
            disabled={sharing}
            className="gap-2"
          >
            {sharing ? <Loader2 className="size-4 animate-spin" /> : <Share2 className="size-4" />}
            <span>{sharing ? 'Preparing…' : 'Share'}</span>
            {!sharing && <ChevronDown className="size-3.5 text-gray-400" />}
          </Button>

          {shareOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShareOpen(false)} />
              <div className="absolute right-0 top-full mt-1 z-50 w-56 rounded-xl border border-gray-200 bg-white shadow-lg overflow-hidden">
                {shareActions.map((action, i) => {
                  const Icon = action.icon
                  return (
                    <button
                      key={i}
                      onClick={action.onClick}
                      disabled={action.disabled}
                      className={cn(
                        'w-full flex items-center gap-3 px-4 py-3 text-sm text-left transition-colors',
                        action.disabled
                          ? 'text-gray-300 cursor-not-allowed'
                          : action.primary
                            ? 'text-emerald-700 hover:bg-emerald-50 font-medium'
                            : 'text-gray-700 hover:bg-gray-50'
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span>{action.label}</span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
