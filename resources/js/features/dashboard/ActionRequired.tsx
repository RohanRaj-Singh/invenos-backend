import { Link } from '@inertiajs/react'
import { AlertTriangle, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ActionItem {
  label: string
  href: string
  count: number
  hint?: string
  tone?: 'warning' | 'negative'
}

/**
 * Operational issues that genuinely need attention. Renders nothing when there
 * is nothing to do — an empty warning panel trains people to ignore it.
 */
export function ActionRequired({ items }: { items: ActionItem[] }) {
  const visible = items.filter((item) => item.count > 0)

  if (visible.length === 0) return null

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="border-b border-border px-4 py-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Needs attention
        </h2>
      </div>
      <ul className="divide-y divide-border">
        {visible.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/40"
            >
              <AlertTriangle
                className={cn(
                  'size-3.5 shrink-0',
                  item.tone === 'negative' ? 'text-red-500' : 'text-amber-500'
                )}
              />
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">{item.label}</span>
              {item.hint && <span className="hidden text-[11px] text-muted-foreground sm:inline">{item.hint}</span>}
              <span
                className={cn(
                  'shrink-0 text-sm font-semibold tabular-nums',
                  item.tone === 'negative' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'
                )}
              >
                {item.count.toLocaleString()}
              </span>
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/40" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
