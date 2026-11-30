import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCurrency, formatCurrencyShort, formatDate } from '@/lib/format'

export interface TrendPoint {
  date: string
  sales: number
  purchases: number
}

interface ChartTooltipEntry {
  dataKey?: string | number
  value?: number | string
}

function TrendTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <div className="mb-1 font-medium text-foreground">{formatDate(String(label))}</div>
      {(payload as ChartTooltipEntry[]).map((entry) => (
        <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4 text-muted-foreground">
          <span className="capitalize">{String(entry.dataKey)}</span>
          <span className="font-medium tabular-nums text-foreground">
            {formatCurrency(Number(entry.value ?? 0))}
          </span>
        </div>
      ))}
    </div>
  )
}

/**
 * Revenue over the selected period. Purchases are drawn only when the viewer is
 * allowed to see them, so the caller passes `showPurchases={false}` otherwise.
 */
export function RevenueTrendChart({
  data,
  showPurchases = false,
  height = 240,
}: {
  data: TrendPoint[]
  showPurchases?: boolean
  height?: number
}) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-xs text-muted-foreground">No activity in this period.</p>
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(value: string) => formatDate(value).replace(/ \d{4}$/, '')}
            tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={(value: number) => formatCurrencyShort(value)}
            tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
            tickLine={false}
            axisLine={false}
            width={64}
          />
          <Tooltip content={<TrendTooltip />} />

          <Area
            type="monotone"
            dataKey="sales"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#revenueFill)"
            dot={false}
            activeDot={{ r: 3 }}
          />

          {showPurchases && (
            <Area
              type="monotone"
              dataKey="purchases"
              stroke="var(--muted-foreground)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              fill="none"
              dot={false}
              activeDot={{ r: 3 }}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
