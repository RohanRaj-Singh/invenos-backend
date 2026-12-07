export type Dict = Record<string, any>

export interface Draft {
  id: number | null
  name: string
  document_type: string
  paper_format: string
  layout: string
  is_default: boolean
  custom_width_mm: string
  custom_height_mm: string
  visibility: Record<string, boolean>
  text: { document_title: string; header_text: string; footer_text: string; terms: string }
  branding: { logo_width_mm: string; logo_align: string }
}

export const VISIBILITY_SECTIONS: { title: string; keys: [string, string][] }[] = [
  {
    title: 'Business identity',
    keys: [
      ['show_business_logo', 'Logo'],
      ['show_business_name', 'Business name'],
      ['show_business_address', 'Address'],
      ['show_business_phone', 'Phone'],
      ['show_business_email', 'Email'],
      ['show_business_website', 'Website'],
      ['show_tax_number', 'Tax number'],
    ],
  },
  {
    title: 'Transaction',
    keys: [
      ['show_document_number', 'Document number'],
      ['show_date', 'Date'],
      ['show_time', 'Time'],
      ['show_party_name', 'Customer / supplier'],
      ['show_party_phone', 'Party phone'],
      ['show_party_address', 'Party address'],
      ['show_prepared_by', 'Prepared by'],
      ['show_payment_status', 'Payment status'],
      ['show_payment_method', 'Payment method'],
    ],
  },
  {
    title: 'Line items',
    keys: [
      ['show_item_sku', 'SKU'],
      ['show_item_barcode', 'Barcode'],
      ['show_item_unit', 'Unit'],
      ['show_item_price', 'Unit price'],
      ['show_item_discount', 'Discount'],
    ],
  },
  {
    title: 'Financial summary',
    keys: [
      ['show_subtotal', 'Subtotal'],
      ['show_discount', 'Discount'],
      ['show_grand_total', 'Grand total'],
      ['show_amount_tendered', 'Amount tendered'],
      ['show_amount_applied', 'Amount applied'],
      ['show_advance', 'Advance held'],
      ['show_change', 'Change returned'],
      ['show_outstanding', 'Outstanding'],
    ],
  },
  {
    title: 'Footer',
    keys: [
      ['show_header_text', 'Header message'],
      ['show_footer_text', 'Footer message'],
      ['show_terms', 'Notes & terms'],
      ['show_signatures', 'Signature block'],
      ['show_print_date', 'Printed date'],
    ],
  },
]

/**
 * The fields most businesses print. Kept deliberately small: the editor shows
 * these first, and everything else lives under Advanced so a profile is not a
 * wall of 34 checkboxes.
 */
export const RECOMMENDED_FIELDS: { title: string; keys: [string, string][] }[] = [
  {
    title: 'Business identity',
    keys: [
      ['show_business_logo', 'Logo'],
      ['show_business_name', 'Business name'],
      ['show_business_address', 'Address'],
      ['show_business_phone', 'Phone'],
    ],
  },
  {
    title: 'Transaction',
    keys: [
      ['show_document_number', 'Document number'],
      ['show_date', 'Date'],
      ['show_party_name', 'Customer / supplier'],
      ['show_payment_status', 'Payment status'],
    ],
  },
  {
    title: 'Items and totals',
    keys: [
      ['show_item_unit', 'Unit'],
      ['show_item_price', 'Unit price'],
      ['show_grand_total', 'Grand total'],
    ],
  },
  {
    title: 'Footer',
    keys: [['show_terms', 'Notes & terms']],
  },
]

const RECOMMENDED_KEY_SET = new Set(RECOMMENDED_FIELDS.flatMap((group) => group.keys.map(([key]) => key)))

export const ADVANCED_SECTIONS = VISIBILITY_SECTIONS.map((section) => ({
  title: section.title,
  keys: section.keys.filter(([key]) => !RECOMMENDED_KEY_SET.has(key)),
})).filter((section) => section.keys.length > 0)

/**
 * The starting visibility for a new profile. Recommended fields are on;
 * a handful of always-useful extras (tax number, subtotal, notes) are on too.
 */
export function recommendedVisibility(): Record<string, boolean> {
  const visibility: Record<string, boolean> = {}

  for (const section of VISIBILITY_SECTIONS) {
    for (const [key] of section.keys) visibility[key] = RECOMMENDED_KEY_SET.has(key)
  }

  Object.assign(visibility, {
    show_tax_number: true,
    show_item_discount: true,
    show_subtotal: true,
    show_discount: true,
    show_amount_applied: true,
    show_header_text: true,
    show_footer_text: true,
  })

  return visibility
}

/** A document type's paper options, filtered to what it can actually print on. */
export function formatsFor(type: Dict, paperFormats: Dict): Dict[] {
  return Object.values(paperFormats).filter((f) => (type.formats as string[]).includes(f.id))
}

/**
 * A legacy thermal alias displays and selects as its canonical width.
 * The stored id is left alone until the customer explicitly picks a card.
 */
export function canonicalPaperId(id: string, paperFormats: Dict): string {
  return paperFormats[id]?.aliasOf ?? id
}

export function draftFor(type: Dict, profile?: Dict): Draft {
  const base = {
    id: profile?.id ?? null,
    name: profile?.name ?? '',
    document_type: profile?.document_type ?? type.id,
    paper_format: profile?.paper_format ?? type.defaultFormat,
    layout: profile?.layout ?? type.defaultLayout,
    is_default: profile?.is_default ?? false,
    custom_width_mm: profile?.custom_width_mm != null ? String(profile.custom_width_mm) : '',
    custom_height_mm: profile?.custom_height_mm != null ? String(profile.custom_height_mm) : '',
  }

  const storedVisibility = profile?.config?.visibility ?? {}

  return {
    ...base,
    visibility: profile ? { ...storedVisibility } : recommendedVisibility(),
    text: {
      document_title: profile?.config?.text?.document_title ?? '',
      header_text: profile?.config?.text?.header_text ?? '',
      footer_text: profile?.config?.text?.footer_text ?? '',
      terms: profile?.config?.text?.terms ?? '',
    },
    branding: {
      logo_width_mm: profile?.config?.branding?.logo_width_mm != null ? String(profile.config.branding.logo_width_mm) : '34',
      logo_align: profile?.config?.branding?.logo_align ?? 'left',
    },
  }
}

export function payload(draft: Draft) {
  return {
    name: draft.name,
    document_type: draft.document_type,
    paper_format: draft.paper_format,
    layout: draft.layout,
    is_default: draft.is_default,
    custom_width_mm: draft.paper_format === 'custom' && draft.custom_width_mm !== '' ? Number(draft.custom_width_mm) : null,
    custom_height_mm: draft.paper_format === 'custom' && draft.custom_height_mm !== '' ? Number(draft.custom_height_mm) : null,
    config: {
      visibility: draft.visibility,
      text: Object.fromEntries(Object.entries(draft.text).map(([k, v]) => [k, v === '' ? null : v])),
      branding: {
        logo_width_mm: draft.branding.logo_width_mm !== '' ? Number(draft.branding.logo_width_mm) : 34,
        logo_align: draft.branding.logo_align,
      },
    },
  }
}

/**
 * Flatten a nested object into PHP-style bracket query params.
 *
 * `?config[visibility][show_subtotal]=false` arrives in Laravel as a real
 * nested array; a JSON string in one param would not survive `$request->input()`.
 */
export function flattenIntoParams(value: unknown, prefix: string, params: URLSearchParams): void {
  if (value === null || value === undefined) return

  if (typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      flattenIntoParams(child, `${prefix}[${key}]`, params)
    }
    return
  }

  params.set(prefix, String(value))
}

/** A one-line summary of how much a profile hides, for the profile row. */
export function hiddenFieldsSummary(profile: Dict): string {
  const visibility = (profile?.config?.visibility ?? {}) as Record<string, boolean>
  const hidden = Object.values(visibility).filter((value) => value === false).length

  if (hidden === 0) return 'All fields shown'
  return `${hidden} field${hidden === 1 ? '' : 's'} hidden`
}
