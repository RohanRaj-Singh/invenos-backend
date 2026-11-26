import { useRef, useState } from 'react'
import { Head, router } from '@inertiajs/react'
import { ArrowLeft, FileSpreadsheet, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Field {
  value: string
  label: string
}

interface ImportPageProps {
  fields: Field[]
  maxRows: number
  maxBytes: number
}

export default function ProductImportIndexPage({ fields, maxRows, maxBytes }: ImportPageProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!file || uploading) return

    setUploading(true)
    router.post('/inventory/import/upload', { file }, {
      forceFormData: true,
      onError: () => setUploading(false),
      onFinish: () => setUploading(false),
    })
  }

  return (
    <>
      <Head title="Import Products" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-5">
        <div>
          <button
            onClick={() => router.visit('/inventory')}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2"
          >
            <ArrowLeft className="size-3.5" /> Back to Inventory
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Import Products</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Upload a spreadsheet to create products in this company. Existing products are never overwritten.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center">
                <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileSpreadsheet className="size-5" />
                </div>

                {file ? (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB · .{file.name.split('.').pop()?.toLowerCase()}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Choose a spreadsheet</p>
                    <p className="text-xs text-muted-foreground">
                      XLSX, XLS or CSV · up to {(maxBytes / 1024 / 1024).toFixed(0)} MB · {maxRows.toLocaleString()} rows
                    </p>
                  </div>
                )}

                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="sr-only"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                />

                <Button type="button" variant="outline" className="gap-1.5" onClick={() => inputRef.current?.click()}>
                  <Upload className="size-4" />
                  {file ? 'Choose a different file' : 'Select file'}
                </Button>
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                Columns are detected automatically. You can map them yourself on the next step.
                Download the{' '}
                <a href="/inventory/import-template.csv" className="text-primary underline underline-offset-2">
                  import template
                </a>{' '}
                to see the expected shape.
              </p>
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => router.visit('/inventory')}>
              Cancel
            </Button>
            <Button type="submit" disabled={!file || uploading}>
              {uploading ? 'Uploading...' : 'Continue'}
            </Button>
          </div>
        </form>

        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer">Importable fields</summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fields.map((field) => (
              <span key={field.value} className="rounded-md border border-border px-2 py-1">
                {field.label}
              </span>
            ))}
          </div>
        </details>
      </div>
    </>
  )
}
