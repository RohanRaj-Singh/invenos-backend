import { useState } from 'react'
import { Head, router } from '@inertiajs/react'
import { ArrowLeft, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Field {
  value: string
  label: string
}

interface MappingProps {
  token: string
  file: { name: string; extension: string }
  headers: string[]
  mapping: Record<string, number | null>
  fields: Field[]
  rows: (string | null)[][]
}

export default function ProductImportMappingPage({ token, file, headers, mapping, fields, rows }: MappingProps) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      fields.map((field) => [field.value, mapping[field.value] === null || mapping[field.value] === undefined
        ? ''
        : String(mapping[field.value])]),
    ),
  )
  const [saving, setSaving] = useState(false)

  const usedColumns = Object.values(values).filter((value) => value !== '')
  const hasDuplicates = new Set(usedColumns).size !== usedColumns.length
  const requiredMapped = values.name !== '' && values.sku !== ''

  const submit = () => {
    if (saving || hasDuplicates || !requiredMapped) return

    setSaving(true)
    router.post(`/inventory/import/${token}/mapping`, {
      mapping: Object.fromEntries(
        Object.entries(values).map(([field, column]) => [field, column === '' ? null : Number(column)]),
      ),
    }, { onError: () => setSaving(false), onFinish: () => setSaving(false) })
  }

  const autoDetect = () => router.get(`/inventory/import/${token}/mapping`, {}, { preserveScroll: true })

  return (
    <>
      <Head title="Map Columns" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-5">
        <div>
          <button
            onClick={() => router.visit(`/inventory/import/${token}/preview`)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2"
          >
            <ArrowLeft className="size-3.5" /> Back to preview
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Map columns</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {file.name} — match each Invenos field to a spreadsheet column.
          </p>
        </div>

        <Card>
          <CardContent className="divide-y divide-border p-0">
            {fields.map((field) => {
              const required = field.value === 'name' || field.value === 'sku'
              const duplicate = values[field.value] !== ''
                && Object.entries(values).filter(([, column]) => column === values[field.value]).length > 1

              return (
                <div key={field.value} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {field.label}
                      {required && <span className="ml-1 text-xs text-red-500">required</span>}
                    </p>
                  </div>
                  <select
                    value={values[field.value] ?? ''}
                    onChange={(event) => setValues((prev) => ({ ...prev, [field.value]: event.target.value }))}
                    className={`h-9 w-56 rounded-lg border bg-background px-2 text-sm outline-none focus:border-ring ${
                      duplicate ? 'border-red-400' : 'border-input'
                    }`}
                  >
                    <option value="">Not imported</option>
                    {headers.map((header, index) => (
                      <option key={`${header}-${index}`} value={index}>
                        {header || `Column ${index + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {hasDuplicates && (
          <p className="text-xs text-red-500">Two fields point at the same column. Give each field its own column.</p>
        )}

        {rows.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">First rows</p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-muted-foreground">
                      {headers.map((header, index) => (
                        <th key={index} className="whitespace-nowrap px-2 py-1 font-medium">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-t border-border">
                        {headers.map((_, columnIndex) => (
                          <td key={columnIndex} className="whitespace-nowrap px-2 py-1 text-muted-foreground">
                            {row[columnIndex] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" className="gap-1.5" onClick={autoDetect}>
            <Wand2 className="size-3.5" /> Auto-detect
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => router.visit('/inventory')}>Cancel</Button>
            <Button onClick={submit} disabled={saving || hasDuplicates || !requiredMapped}>
              {saving ? 'Saving...' : 'Continue'}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
