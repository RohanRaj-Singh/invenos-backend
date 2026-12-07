import { type DocumentContext, documentTitle, visibilityOf } from '@/domain/printing/context'

interface BusinessHeaderProps {
  document: DocumentContext
  /** Shown when the profile has no title of its own. */
  fallbackTitle: string
  compact?: boolean
}

/**
 * The business's identity, as the resolved context presents it.
 *
 * The logo's width and alignment come from the profile's branding settings, so
 * the same logo can sit large and centred on a receipt and small and left on an
 * invoice without a second upload.
 */
export default function BusinessHeader({ document, fallbackTitle, compact = false }: BusinessHeaderProps) {
  const b = document.branding || {}
  const v = visibilityOf(document)
  const show = (key: string, def = true) => v[key as keyof typeof v] ?? def

  const logoWidthMm = document.config.branding.logo_width_mm
  const logoAlign = document.config.branding.logo_align

  return (
    <div className="mb-5">
      <div className={`flex items-start ${logoAlign === 'center' ? 'flex-col items-center text-center' : 'justify-between'}`}>
        <div className="flex items-start gap-4">
          {show('show_business_logo') && b.business_logo && (
            <img
              src={b.business_logo}
              alt=""
              className="object-contain shrink-0"
              style={{ width: `${logoWidthMm}mm`, maxHeight: compact ? '16mm' : '24mm' }}
            />
          )}
          <div>
            {show('show_business_name') && (
              <h1 className={compact ? 'text-lg font-bold text-gray-900' : 'text-xl font-bold text-gray-900'}>
                {b.business_name || ''}
              </h1>
            )}
            {show('show_business_address') && b.address && (
              <p className="text-xs text-gray-500 mt-0.5">{b.address}</p>
            )}
            <div className="text-xs text-gray-500 mt-1 space-x-3">
              {show('show_business_phone') && b.phone && <span>{b.phone}</span>}
              {show('show_business_email') && b.email && <span>{b.email}</span>}
              {show('show_business_website') && b.website && <span>{b.website}</span>}
            </div>
            {show('show_tax_number') && b.tax_number && (
              <p className="text-xs text-gray-500 mt-1">NTN: {b.tax_number}</p>
            )}
          </div>
        </div>
        <h2 className={`${compact ? 'text-base' : 'text-lg'} font-bold text-gray-800 uppercase tracking-wide shrink-0`}>
          {documentTitle(document, fallbackTitle)}
        </h2>
      </div>
      <hr className="border-t-2 border-gray-800 mt-4" />
    </div>
  )
}
