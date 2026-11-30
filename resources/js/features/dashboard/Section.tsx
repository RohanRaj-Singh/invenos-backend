import { cn } from '@/lib/utils'

interface SectionProps {
  title: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
}

/**
 * One bordered panel with a heading row. Replaces the Card + CardHeader +
 * CardContent pattern so every dashboard section shares the same surface.
 */
export function Section({ title, action, children, className, bodyClassName }: SectionProps) {
  return (
    <section className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
        {action}
      </div>
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  )
}

/** Compact secondary link used in section headers. */
export function SectionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="text-[11px] font-medium text-primary hover:underline">
      {children}
    </a>
  )
}
