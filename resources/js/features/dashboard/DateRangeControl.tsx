import { router } from '@inertiajs/react'
import { cn } from '@/lib/utils'

export interface DashboardPeriod {
  preset: string
  from: string
  to: string
}

// Mirrors DateRangeResolver::PRESETS on the backend; the server resolves these
// so the browser never computes its own date maths.
const PRESETS: { value: string; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'last7', label: '7 days' },
  { value: 'last30', label: '30 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'last90', label: '90 days' },
]

/**
 * Period selector that actually re-queries the server. Every KPI and chart on
 * the dashboard moves together because they all come from one period.
 */
export function DateRangeControl({ period, url }: { period: DashboardPeriod; url: string }) {
  const go = (preset: string) => {
    router.get(url, { preset }, { preserveState: true, preserveScroll: true, replace: true })
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {PRESETS.map((preset) => (
        <button
          key={preset.value}
          type="button"
          onClick={() => go(preset.value)}
          className={cn(
            'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
            period.preset === preset.value
              ? 'bg-foreground text-background'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
          aria-pressed={period.preset === preset.value}
        >
          {preset.label}
        </button>
      ))}
    </div>
  )
}
