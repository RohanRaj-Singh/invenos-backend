import { type DocumentContext, visibilityOf } from '@/domain/printing/context'
import InvoiceMeta, { formatDisplayDate, PaymentBadge } from './InvoiceMeta'

interface DocumentMetaProps {
  document: DocumentContext
  partyLabel: string
  partyName?: string | null
  partyPhone?: string | null
  partyAddress?: string | null
  /** Shown when the party has no name, e.g. "Walk-in Customer". */
  partyFallback?: string
  numberLabel: string
  number?: string | null
  date?: string | null
  createdAt?: string | null
  /** Renders a payment-status pill when present. */
  paymentStatus?: string | null
  /** Renders a plain status pill instead (returns). */
  status?: string | null
  preparedBy?: string | null
  preparedByLabel?: string
}

/**
 * The party and document metadata block every sheet document opens with.
 *
 * Shared by the print pages and the settings preview so the two cannot drift:
 * a field hidden in one is hidden in both, and the preview shows the same
 * customer, number, date and prepared-by the paper will.
 */
export default function DocumentMeta({
  document,
  partyLabel,
  partyName,
  partyPhone,
  partyAddress,
  partyFallback,
  numberLabel,
  number,
  date,
  createdAt,
  paymentStatus,
  status,
  preparedBy,
  preparedByLabel = 'Prepared by',
}: DocumentMetaProps) {
  const v = visibilityOf(document)
  const show = (key: string, def = true) => v[key as keyof typeof v] ?? def

  return (
    <div className="flex items-start justify-between mb-5">
      <div>
        {show('show_party_name') && (
          <>
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{partyLabel}</p>
            <p className="text-base font-bold text-gray-900">{partyName || partyFallback || '—'}</p>
          </>
        )}
        {show('show_party_phone') && partyPhone && <p className="text-sm text-gray-600">{partyPhone}</p>}
        {show('show_party_address') && partyAddress && <p className="text-sm text-gray-600">{partyAddress}</p>}
        {show('show_prepared_by') && preparedBy && (
          <div className="mt-3">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{preparedByLabel}</p>
            <p className="text-sm text-gray-600">{preparedBy}</p>
          </div>
        )}
      </div>

      <div className="text-right space-y-1">
        {show('show_document_number') && number && <InvoiceMeta label={numberLabel} value={number} highlight />}
        {show('show_date') && date && <InvoiceMeta label="Date" value={formatDisplayDate(date)} />}
        {show('show_time') && createdAt && (
          <InvoiceMeta label="Time" value={new Date(createdAt).toLocaleTimeString()} />
        )}
        {status
          ? show('show_payment_status') && (
              <span className="inline-block text-xs font-medium capitalize bg-gray-100 rounded px-2 py-0.5 mt-2">
                {status}
              </span>
            )
          : paymentStatus
            ? show('show_payment_status') && (
                <div className="flex items-center justify-end gap-2 mt-2">
                  <PaymentBadge status={paymentStatus} />
                </div>
              )
            : null}
      </div>
    </div>
  )
}
