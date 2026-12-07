import { formatCurrency } from '@/lib/format'
import { type DocumentContext, visibilityOf } from '@/domain/printing/context'

const methodLabels: Record<string, string> = {
  cash: 'Cash',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  card: 'Card',
  transfer: 'Bank Transfer',
}

interface PaymentBodyProps {
  ctx: DocumentContext
  transaction: Record<string, any>
  compact?: boolean
}

/**
 * A payment acknowledgement's body.
 *
 * One amount, one method and the note that explains it — the same shape the
 * payment PDF draws. Party and reference metadata live in DocumentMeta so this
 * component stays about the money itself.
 */
export default function PaymentBody({ ctx, transaction: p, compact = false }: PaymentBodyProps) {
  const v = visibilityOf(ctx)
  const show = (key: string, def = true) => v[key as keyof typeof v] ?? def
  const direction = String(p.direction ?? 'in').toLowerCase() === 'in'
  const label = direction ? 'Amount Received' : 'Amount Paid'
  const method = methodLabels[p.method] || p.method || ''

  return (
    <>
      <div className={`text-center ${compact ? 'py-4 mb-3 border-y border-dashed' : 'py-6 mb-5 border-y border-gray-200'}`}>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
        <p className={`font-bold text-gray-900 ${compact ? 'text-lg' : 'text-3xl'}`}>
          {formatCurrency(p.amount ?? 0)}
        </p>
        {show('show_payment_method') && method && (
          <p className="text-sm text-gray-500 mt-1">{method}</p>
        )}
      </div>

      <div className={`grid gap-4 mb-5 ${compact ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {show('show_payment_method') && method && (
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Method</p>
            <p className="text-sm font-medium text-gray-900 mt-0.5">{method}</p>
          </div>
        )}
        {show('show_date') && p.date && (
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Date</p>
            <p className="text-sm font-medium text-gray-900 mt-0.5">
              {new Date(p.date).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>

      {show('show_terms') && p.description && (
        <div className="mb-5">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Note</p>
          <p className="text-sm text-gray-700 bg-gray-50 rounded px-3 py-2">{p.description}</p>
        </div>
      )}
    </>
  )
}
