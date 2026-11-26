import { useState } from 'react'
import { Head, router } from '@inertiajs/react'
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface ValidatedRow {
  index: number
  values: Record<string, string | null>
  errors: string[]
  warnings: string[]
}

interface Totals {
  rows: number
  valid: number
  invalid: number
  duplicate: number
  missing_required: number
}

interface ValidateProps {
  token: string
  file: { name: string; extension: string }
  totals: Totals
  rows: ValidatedRow[]
  skipRows: number[]
}

export default function ProductImportValidatePage({ token, file, totals, rows, skipRows }: ValidateProps) {
  const [skipped, setSkipped] = useState<number[]>(skipRows)
  const [importing, setImporting] = useState(false)

  const problemRows = rows.filter((row) => row.errors.length > 0 || row.warnings.length > 0)
  const importable = totals.valid

  const toggle = (index: number) =>
    setSkipped((prev) => (prev.includes(index) ? prev.filter((value) => value !== index) : [...prev, index]))

  const confirm = () => {
    if (importing) return
    setImporting(true)
    router.post(`/inventory/import/${token}/confirm`, { skip_rows: skipped }, {
      onError: () => setImporting(false),
      onFinish: () => setImporting(false),
    })
  }

  return (
    <>
      <Head title="Review Import" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5">
        <div>
          <button
            onClick={() => router.visit(`/inventory/import/${token}/preview`)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2"
          >
            <ArrowLeft className="size-3.5" /> Back to preview
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Review rows</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {file.name} — {importable} of {totals.rows} rows will be imported.
          </p>
        </div>

        {problemRows.length === 0 ? (
          <Card>
            <CardContent className="flex items-center gap-3 p-4 text-sm">
              <CheckCircle2 className="size-4 text-emerald-600" />
              <p className="text-muted-foreground">Every row looks valid. Nothing to skip.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="flex items-center gap-2 border-b border-border px-4 py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <AlertTriangle className="size-3.5 text-amber-600" />
                {problemRows.length} row{problemRows.length === 1 ? '' : 's'} need attention
              </div>
              <div className="max-h-[26rem] overflow-y-auto divide-y divide-border">
                {problemRows.map((row) => {
                  const isSkipped = skipped.includes(row.index)
                  const blocking = row.errors.length > 0

                  return (
                    <div key={row.index} className="flex items-start gap-3 p-3">
                      <button
                        type="button"
                        onClick={() => toggle(row.index)}
                        aria-pressed={isSkipped}
                        className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border ${
                          isSkipped ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
                        }`}
                      >
                        {isSkipped && <Check className="size-3" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Row {row.index + 2}</span>
                          {blocking
                            ? <XCircle className="size-3.5 text-red-500" />
                            : <AlertTriangle className="size-3.5 text-amber-600" />}
                          <span className="truncate text-sm font-medium">
                            {row.values.name || '(no name)'} · {row.values.sku || '(no SKU)'}
                          </span>
                        </div>
                        <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                          {[...row.errors, ...row.warnings].map((message, index) => (
                            <li key={index}>{message}</li>
                          ))}
                        </ul>
                      </div>
                      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        {blocking ? 'skipped' : isSkipped ? 'skip' : 'will import'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {skipped.length} marked to skip · excludes rows that cannot be imported anyway
          </p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => router.visit('/inventory')}>Cancel</Button>
            <Button onClick={confirm} disabled={importing}>
              {importing ? 'Importing...' : `Import ${importable} product${importable === 1 ? '' : 's'}`}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
