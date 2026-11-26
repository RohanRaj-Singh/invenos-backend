import { Head, router } from '@inertiajs/react'
import { AlertTriangle, ArrowLeft, CheckCircle2, FileSpreadsheet, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Totals {
  rows: number
  valid: number
  invalid: number
  duplicate: number
  missing_required: number
}

interface PreviewProps {
  token: string
  file: { name: string; extension: string }
  totals: Totals
  missingRequired: string[]
  maxRows: number
}

export default function ProductImportPreviewPage({ token, file, totals, missingRequired }: PreviewProps) {
  const blocked = missingRequired.length > 0

  return (
    <>
      <Head title="Import Preview" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-5">
        <div>
          <button
            onClick={() => router.visit('/inventory/import')}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2"
          >
            <ArrowLeft className="size-3.5" /> Choose another file
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Preview</h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
            <FileSpreadsheet className="size-3.5" />
            {file.name}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Rows" value={totals.rows} tone="neutral" />
          <Stat label="Ready" value={totals.valid} tone="good" />
          <Stat label="Needs fixes" value={totals.invalid} tone="bad" />
          <Stat label="Duplicates" value={totals.duplicate} tone="warn" />
        </div>

        {blocked && (
          <Card>
            <CardContent className="flex items-start gap-3 p-4 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-medium">Columns still need mapping</p>
                <p className="text-muted-foreground mt-0.5">
                  Map a spreadsheet column to {missingRequired.join(' and ')} before continuing.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {!blocked && totals.missing_required > 0 && (
          <Card>
            <CardContent className="flex items-start gap-3 p-4 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <p className="text-muted-foreground">
                {totals.missing_required} row{totals.missing_required === 1 ? '' : 's'} are missing a required
                field and will be skipped.
              </p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            Nothing has been imported yet. Next you can confirm which column maps to which field,
            review problem rows, and then import.
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => router.visit('/inventory/import')}>
            Cancel
          </Button>
          {blocked ? (
            <Button onClick={() => router.visit(`/inventory/import/${token}/mapping`)}>
              Map columns
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => router.visit(`/inventory/import/${token}/mapping`)}>
                Map columns
              </Button>
              <Button onClick={() => router.visit(`/inventory/import/${token}/validate`)}>
                Review rows
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  )
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'neutral' | 'good' | 'bad' | 'warn' }) {
  const icon = {
    neutral: null,
    good: <CheckCircle2 className="size-3.5 text-emerald-600" />,
    bad: <XCircle className="size-3.5 text-red-500" />,
    warn: <AlertTriangle className="size-3.5 text-amber-600" />,
  }[tone]

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {icon}
          <span>{label}</span>
        </div>
        <p className="mt-1 text-lg font-semibold tabular-nums">{value.toLocaleString()}</p>
      </CardContent>
    </Card>
  )
}
