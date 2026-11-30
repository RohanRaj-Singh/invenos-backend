import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCurrency, formatCurrencyShort } from '@/lib/format'

export interface CategoryPoint {
  label: string
  value: number
}

/** Restrained palette — the dashboard uses one accent, not a rainbow. */
const BAR_COLORS = ['var(--primary)', '#0d9488', '#14b8a6', '#5eead4', '#99f6e4']

function CategoryTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null

  const entry = payload[0]
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <div className="mb-1 font-medium text-foreground">{entry.payload.label}</div>
      <div className="tabular-nums text-muted-foreground">{formatCurrency(Number(entry.value ?? 0))}</div>
    </div>
  )
}

/**
 * Horizontal bar chart for a value distribution (stock value by category,
 * payment mix). Horizontal because labels are words, not dates.
 */
export function CategoryBarChart({
  data,
  height = 240,
  valueLabel = 'Value',
}: {
  data: CategoryPoint[]
  height?: number
  valueLabel?: string
}) {
  const rows = data.filter((row) => row.value > 0)

  if (rows.length === 0) {
    return <p className="py-10 text-center text-xs text-muted-foreground">Nothing to show for this period.</p>
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(value: number) => formatCurrencyShort(value)}
            tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={104}
            tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<CategoryTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.4 }} />
          <Bar dataKey="value" name={valueLabel} radius={[0, 3, 3, 0]} maxBarSize={22}>
            {rows.map((row, index) => (
              <Cell key={row.label} fill={BAR_COLORS[index % BAR_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
