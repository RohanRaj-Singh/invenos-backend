import { useState } from 'react'
import { Head, router } from '@inertiajs/react'
import { CalendarDays, Plus, Save, Settings2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface StitchingSettingsProps {
  settings: Record<string, any>
  units: string[]
  weekdays: { value: number; label: string }[]
}

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring'

export default function StitchingSettingsPage({ settings, units, weekdays }: StitchingSettingsProps) {
  const [orderPrefix, setOrderPrefix] = useState(String(settings.order_prefix ?? 'ST'))
  const [standardDays, setStandardDays] = useState(String(settings.standard_working_days ?? 5))
  const [urgentDays, setUrgentDays] = useState(String(settings.urgent_working_days ?? 2))
  const [workingDays, setWorkingDays] = useState<number[]>((settings.working_days ?? [1, 2, 3, 4, 5, 6]).map(Number))
  const [holidays, setHolidays] = useState<string[]>(settings.holidays ?? [])
  const [holidayInput, setHolidayInput] = useState('')
  const [defaultUnit, setDefaultUnit] = useState(String(settings.default_unit ?? 'in'))
  const [defaultCharge, setDefaultCharge] = useState(String(settings.default_stitching_charge ?? 0))
  const [defaultTerms, setDefaultTerms] = useState(String(settings.default_terms ?? ''))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const toggleDay = (day: number) => {
    setWorkingDays((previous) =>
      previous.includes(day) ? previous.filter((value) => value !== day) : [...previous, day].sort(),
    )
  }

  const addHoliday = () => {
    if (!holidayInput || holidays.includes(holidayInput)) return
    setHolidays((previous) => [...previous, holidayInput].sort())
    setHolidayInput('')
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    router.put('/stitching/settings', {
      settings: {
        order_prefix: orderPrefix,
        standard_working_days: Number(standardDays) || 1,
        urgent_working_days: Number(urgentDays) || 1,
        working_days: workingDays,
        holidays,
        default_unit: defaultUnit,
        default_stitching_charge: defaultCharge || '0',
        default_terms: defaultTerms,
      },
    }, {
      preserveScroll: true,
      onStart: () => setSaving(true),
      onFinish: () => setSaving(false),
      onError: (serverErrors: Record<string, string>) => setErrors(serverErrors),
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8">
      <Head title="Stitching Settings" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <Settings2 className="size-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Stitching</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Stitching Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Applies to this company only. New orders use these values; existing orders keep their snapshots.
          </p>
        </div>
        <Button size="sm" className="h-9 gap-1.5 shadow-sm" onClick={submit} disabled={saving}>
          <Save className="size-4" />
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Settings2 className="size-4 text-primary" />
            <CardTitle>Order defaults</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Order number prefix</span>
              <Input value={orderPrefix} onChange={(event) => setOrderPrefix(event.target.value)} maxLength={8} />
              {errors['settings.order_prefix'] && <p className="text-xs text-destructive">{errors['settings.order_prefix']}</p>}
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Default measurement unit</span>
              <select value={defaultUnit} onChange={(event) => setDefaultUnit(event.target.value)} className={selectClass}>
                {units.map((unit) => (
                  <option key={unit} value={unit}>{unit}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground">Default stitching charge</span>
              <Input type="number" min={0} step="0.01" value={defaultCharge} onChange={(event) => setDefaultCharge(event.target.value)} />
              {errors['settings.default_stitching_charge'] && (
                <p className="text-xs text-destructive">{errors['settings.default_stitching_charge']}</p>
              )}
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <CalendarDays className="size-4 text-primary" />
            <CardTitle>Turnaround &amp; working calendar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Standard turnaround (working days)</span>
                <Input type="number" min={1} max={90} value={standardDays} onChange={(event) => setStandardDays(event.target.value)} />
                {errors['settings.standard_working_days'] && (
                  <p className="text-xs text-destructive">{errors['settings.standard_working_days']}</p>
                )}
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground">Urgent turnaround (working days)</span>
                <Input type="number" min={1} max={90} value={urgentDays} onChange={(event) => setUrgentDays(event.target.value)} />
                {errors['settings.urgent_working_days'] && (
                  <p className="text-xs text-destructive">{errors['settings.urgent_working_days']}</p>
                )}
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">Working weekdays</span>
              <div className="flex flex-wrap gap-1.5">
                {weekdays.map((day) => (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                      workingDays.includes(day.value)
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
              {errors['settings.working_days'] && <p className="text-xs text-destructive">{errors['settings.working_days']}</p>}
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">Holidays (non-working dates)</span>
              <div className="flex gap-2">
                <Input type="date" value={holidayInput} onChange={(event) => setHolidayInput(event.target.value)} className="max-w-44" />
                <Button type="button" variant="outline" size="sm" className="h-8 gap-1" onClick={addHoliday} disabled={!holidayInput}>
                  <Plus className="size-3.5" />
                  Add
                </Button>
              </div>
              {holidays.length === 0 ? (
                <p className="text-xs text-muted-foreground">No holidays configured.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {holidays.map((holiday) => (
                    <span key={holiday} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs">
                      {holiday}
                      <button
                        type="button"
                        onClick={() => setHolidays((previous) => previous.filter((value) => value !== holiday))}
                        aria-label={`Remove ${holiday}`}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {Object.entries(errors)
                .filter(([key]) => key.startsWith('settings.holidays'))
                .map(([key, message]) => (
                  <p key={key} className="text-xs text-destructive">{message}</p>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Settings2 className="size-4 text-primary" />
            <CardTitle>Default terms &amp; conditions</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              value={defaultTerms}
              onChange={(event) => setDefaultTerms(event.target.value)}
              rows={5}
              placeholder="Snapshotted onto every new stitching order, then printed on its receipt."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Existing orders keep the terms they were created with.
            </p>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
