import { cn } from '@/lib/utils'

export interface Metric {
  label: string
  value: string
  hint?: string
  tone?: 'default' | 'positive' | 'warning' | 'negative'
}

const toneClass: Record<NonNullable<Metric['tone']>, string> = {
  default: 'text-foreground',
  positive: 'text-emerald-600 dark:text-emerald-400',
  warning: 'text-amber-600 dark:text-amber-400',
  negative: 'text-red-600 dark:text-red-400',
}

// Tailwind only generates classes it can see, so the column count is a map.
const columnsClass: Record<number, string> = {
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
}

/**
 * One bordered strip holding every headline number. Deliberately not a grid of
 * cards — the numbers are the content, the container is only a divider.
 */
export function MetricStrip({ metrics, className }: { metrics: Metric[]; className?: string }) {
  if (metrics.length === 0) return null

  const columns = columnsClass[metrics.length] ?? 'lg:grid-cols-5'

  return (
    <div
      className={cn(
        'grid overflow-hidden rounded-lg border border-border bg-card',
        'grid-cols-2 sm:grid-cols-3',
        columns,
        className
      )}
    >
      {metrics.map((metric, index) => (
        <div
          key={metric.label}
          className={cn(
            'px-4 py-3.5',
            // Hairlines instead of gaps: keeps the strip a single surface.
            index > 0 && 'border-l border-border',
            index >= 2 && 'border-t border-border sm:border-t-0',
            index >= 3 && 'sm:border-t lg:border-t-0'
          )}
        >
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {metric.label}
          </div>
          <div className={cn('mt-1 text-lg font-semibold tabular-nums tracking-tight sm:text-xl', toneClass[metric.tone ?? 'default'])}>
            {metric.value}
          </div>
          {metric.hint && (
            <div className="mt-0.5 text-[11px] text-muted-foreground">{metric.hint}</div>
          )}
        </div>
      ))}
    </div>
  )
}
