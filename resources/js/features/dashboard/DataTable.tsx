import { Link } from '@inertiajs/react'
import { cn } from '@/lib/utils'

export interface Column<T> {
  key: string
  header: string
  /** Right-align and tabular-nums — use for money and quantities. */
  numeric?: boolean
  /** Hide below the sm breakpoint to keep narrow tables readable. */
  hideOnMobile?: boolean
  render: (row: T) => React.ReactNode
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  rowHref?: (row: T) => string
  empty: string
  className?: string
}

/**
 * Compact table for operational lists. When `rowHref` is supplied every cell is
 * wrapped in a link, so the whole row is a tap target rather than a trailing
 * arrow that is unusable on touch.
 */
export function DataTable<T>({ columns, rows, rowKey, rowHref, empty, className }: DataTableProps<T>) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-xs text-muted-foreground">{empty}</p>
  }

  const cellClass = (column: Column<T>, index: number) =>
    cn(
      'border-b border-border/60 px-3 py-2 align-middle',
      column.numeric && 'text-right tabular-nums',
      column.hideOnMobile && 'hidden sm:table-cell',
      index === columns.length - 1 && 'last:border-0'
    )

  return (
    <div className={cn('-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0', className)}>
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  'border-b border-border px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground',
                  column.numeric && 'text-right',
                  column.hideOnMobile && 'hidden sm:table-cell'
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const href = rowHref?.(row)

            return (
              <tr key={rowKey(row)} className="hover:bg-muted/40">
                {columns.map((column, index) => (
                  <td key={column.key} className={cellClass(column, index)}>
                    {href ? (
                      <Link href={href} className="block">
                        {column.render(row)}
                      </Link>
                    ) : (
                      column.render(row)
                    )}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
