import { useState, useRef, useEffect } from 'react'
import { Printer, Download, Share2, ChevronDown, FileSpreadsheet, FileText, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { usePermission } from '@/features/auth/PermissionGuard'

interface ReportToolbarProps {
  onPrint?: () => void
  onRefresh?: () => void
  csvExportUrl?: string
  excelExportUrl?: string
  pdfExportUrl?: string
  shareUrl?: string           // Base URL for share endpoint, e.g. "/reports/share/day-book"
  reportTitle?: string        // Title shown in share dialog
  currentFilters?: Record<string, string>  // Current filter params to pass to share
}

export function ReportToolbar({
  onPrint, onRefresh, csvExportUrl, excelExportUrl, pdfExportUrl,
  shareUrl, reportTitle, currentFilters,
}: ReportToolbarProps) {
  const canPrint = usePermission('reports', 'print')
  const canExport = usePermission('reports', 'export')
  const [exportOpen, setExportOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [sharing, setSharing] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null)
  const shareRef = useRef<HTMLDivElement>(null)

  // Close dropdowns on outside click
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false)
      if (shareRef.current && !shareRef.current.contains(e.target as Node)) setShareOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const buildShareUrl = (format: string) => {
    if (!shareUrl) return '#'
    const params = new URLSearchParams(currentFilters || {})
    params.set('format', format)
    return `${shareUrl}?${params.toString()}`
  }

  const withFilters = (url: string) => {
    if (!currentFilters || Object.keys(currentFilters).length === 0) return url
    const params = new URLSearchParams(currentFilters)
    return `${url}${url.includes('?') ? '&' : '?'}${params.toString()}`
  }

  const handleShare = async () => {
    if (!shareUrl) {
      toast.info('Share not available for this report')
      return
    }

    // Check Web Share API support
    if (!navigator.share || !navigator.canShare) {
      // Fallback: open the PDF; the browser owns the download/save decision.
      window.open(buildShareUrl('pdf'), '_blank')
      toast.info('Opened the PDF in a new tab')
      return
    }

    setSharing(true)
    try {
      // Fetch the PDF
      const response = await fetch(buildShareUrl('share'))
      if (!response.ok) throw new Error(`Share request failed (${response.status})`)
      const data = await response.json()
      if (!data.url) throw new Error('Share response had no file URL')

      // Fetch the file content
      const pdfResponse = await fetch(data.url)
      if (!pdfResponse.ok) throw new Error(`PDF download failed (${pdfResponse.status})`)
      const blob = await pdfResponse.blob()
      const file = new File([blob], data.filename || 'report.pdf', { type: 'application/pdf' })

      // Try native share
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: reportTitle || 'Report',
          text: reportTitle || 'Report from Invenos',
          files: [file],
        })
      } else {
        // Files not supported — try sharing as text with URL
        await navigator.share({
          title: reportTitle || 'Report',
          text: `${reportTitle || 'Report'} — ${buildShareUrl('pdf')}`,
          url: buildShareUrl('pdf'),
        })
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        toast.error('Share failed. Try downloading instead.')
        window.open(buildShareUrl('pdf'), '_blank')
      }
      // AbortError means the user cancelled the native share sheet.
    } finally {
      setSharing(false)
      setShareOpen(false)
    }
  }

  const handlePrint = onPrint || (() => window.print())
  const handleRefresh = onRefresh || (() => window.location.reload())

  return (
    <div className="flex items-center gap-1" data-print="hide">
      {/* Print */}
      {canPrint && (
        <button onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer"
          title="Print">
          <Printer className="size-3.5" />
          <span className="hidden sm:inline">Print</span>
        </button>
      )}

      {/* Export dropdown, only when this report actually offers an export */}
      {canExport && (csvExportUrl || excelExportUrl || pdfExportUrl) && (
      <div className="relative" ref={exportRef}>
        <button onClick={() => setExportOpen(!exportOpen)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer">
          <Download className="size-3.5" />
          <span className="hidden sm:inline">Export</span>
          <ChevronDown className="size-3" />
        </button>
        {exportOpen && (
          <div className="absolute right-0 top-full mt-1 w-40 rounded-xl border border-border bg-card shadow-lg z-50 py-1">
            {csvExportUrl && (
              <a href={withFilters(csvExportUrl)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors">
                <FileSpreadsheet className="size-3.5 text-emerald-600" />
                CSV
              </a>
            )}
            {excelExportUrl && (
              <a href={withFilters(excelExportUrl)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors">
                <FileSpreadsheet className="size-3.5 text-blue-600" />
                Excel
              </a>
            )}
            {pdfExportUrl && (
              <a href={withFilters(pdfExportUrl)} target="_blank" rel="noopener"
                className="flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors">
                <FileText className="size-3.5 text-red-500" />
                PDF
              </a>
            )}
            {!csvExportUrl && !excelExportUrl && !pdfExportUrl && (
              <div className="px-3 py-2 text-xs text-muted-foreground">No export options</div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Share dropdown, only when this report has a share endpoint */}
      {canExport && shareUrl && (
      <div className="relative" ref={shareRef}>
        <button onClick={() => setShareOpen(!shareOpen)} disabled={sharing}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer disabled:opacity-50">
          {sharing ? <Loader2 className="size-3.5 animate-spin" /> : <Share2 className="size-3.5" />}
          <span className="hidden sm:inline">Share</span>
          <ChevronDown className="size-3" />
        </button>
        {shareOpen && (
          <div className="absolute right-0 top-full mt-1 w-48 rounded-xl border border-border bg-card shadow-lg z-50 py-1">
            <button onClick={handleShare}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors text-left">
              <Share2 className="size-3.5 text-primary" />
              Share via...
              <span className="text-[9px] text-muted-foreground ml-auto">PDF</span>
            </button>
            <a href={buildShareUrl('pdf')} target="_blank" rel="noopener"
              className="flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors">
              <Download className="size-3.5" />
              Download PDF
            </a>
          </div>
        )}
      </div>
      )}

      {/* Refresh */}
      <button onClick={handleRefresh}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer"
        title="Refresh">
        <RefreshCw className="size-3.5" />
      </button>
    </div>
  )
}