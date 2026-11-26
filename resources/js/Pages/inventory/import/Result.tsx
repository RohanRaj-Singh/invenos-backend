import { Head, router } from '@inertiajs/react'
import { CheckCircle2, FileSpreadsheet, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface ImportResult {
  imported: number
  skipped: number
  failed: number
  messages: Record<string, string>
}

interface ResultProps {
  token: string
  file: { name: string; extension: string }
  result: ImportResult
}

export default function ProductImportResultPage({ file, result }: ResultProps) {
  const total = result.imported + result.skipped + result.failed

  return (
    <>
      <Head title="Import Result" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Import complete</h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
            <FileSpreadsheet className="size-3.5" />
            {file.name}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Stat label="Imported" value={result.imported} tone="good" />
          <Stat label="Skipped" value={result.skipped} tone="warn" />
          <Stat label="Failed" value={result.failed} tone="bad" />
        </div>

        {result.imported === 0 && (
          <Card>
            <CardContent className="p-4 text-sm text-muted-foreground">
              No products were created. Check the row messages below and the file's required columns.
            </CardContent>
          </Card>
        )}

        {Object.keys(result.messages ?? {}).length > 0 && (
          <Card>
            <CardContent className="p-0">
              <div className="border-b border-border px-4 py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Row messages
              </div>
              <ul className="max-h-[24rem] divide-y divide-border overflow-y-auto">
                {Object.entries(result.messages).map(([index, message]) => (
                  <li key={index} className="flex items-start gap-3 px-4 py-2 text-xs">
                    <span className="shrink-0 text-muted-foreground">Row {Number(index) + 2}</span>
                    <span className="text-muted-foreground">{message}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" onClick={() => router.visit('/inventory/import')}>
            Import another file
          </Button>
          <Button onClick={() => router.visit('/inventory')}>View inventory</Button>
        </div>

        <p className="text-xs text-muted-foreground">{total} rows processed.</p>
      </div>
    </>
  )
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'good' | 'bad' | 'warn' }) {
  const Icon = tone === 'good' ? CheckCircle2 : XCircle
  const colour = tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-red-500' : 'text-amber-600'

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Icon className={`size-3.5 ${colour}`} />
          <span>{label}</span>
        </div>
        <p className="mt-1 text-lg font-semibold tabular-nums">{value.toLocaleString()}</p>
      </CardContent>
    </Card>
  )
}
