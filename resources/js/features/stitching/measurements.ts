import type { GarmentType, MeasurementField, MeasurementSnapshotRow } from './types'

/** Values keyed by field id, pre-filled from a saved profile keyed by code. */
export function fieldValuesFromProfile(
  fields: MeasurementField[],
  measurements: Record<string, string | number>,
): Record<number, string> {
  const values: Record<number, string> = {}

  for (const field of fields) {
    const value = measurements[field.code]
    values[field.id] = value === undefined || value === null ? '' : String(value)
  }

  return values
}

export function emptyFieldValues(fields: MeasurementField[]): Record<number, string> {
  const values: Record<number, string> = {}

  for (const field of fields) {
    values[field.id] = ''
  }

  return values
}

/** Values keyed by field id, taken from an order's immutable snapshot. */
export function snapshotToFieldValues(
  fields: MeasurementField[],
  snapshot: MeasurementSnapshotRow[],
): Record<number, string> {
  const byCode = new Map(snapshot.map((row) => [row.code, row.value]))
  const values: Record<number, string> = {}

  for (const field of fields) {
    values[field.id] = byCode.get(field.code) ?? ''
  }

  return values
}

export function toMeasurementRows(
  fields: MeasurementField[],
  values: Record<number, string>,
): { field_id: number; value: string }[] {
  return fields
    .filter((field) => (values[field.id] ?? '').trim() !== '')
    .map((field) => ({ field_id: field.id, value: values[field.id] }))
}

export function garmentTypeFor(
  garmentTypes: GarmentType[],
  id: number | '',
): GarmentType | undefined {
  return garmentTypes.find((type) => type.id === id)
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/** Today in the browser's local timezone, as YYYY-MM-DD. */
export function todayLocal(): string {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

/** Display-only line preview. The backend recalculates every total. */
export function lineTotalPreview(
  quantity: number,
  unitPrice: string,
  additional: string,
  discount: string,
): number {
  return round2(
    quantity * (Number(unitPrice) || 0) + (Number(additional) || 0) - (Number(discount) || 0),
  )
}

export interface PreviewItem {
  quantity: number
  unit_price: string
  additional_charges: string
  discount_amount: string
}

/** Display-only order preview. The backend is authoritative. */
export function orderPreview(
  items: PreviewItem[],
  additional: string,
  discount: string,
  stitchingOverride?: string | null,
): { stitching: number; lineSum: number; total: number } {
  const lineSum = round2(
    items.reduce(
      (sum, item) =>
        sum + lineTotalPreview(item.quantity, item.unit_price, item.additional_charges, item.discount_amount),
      0,
    ),
  )
  const override = stitchingOverride !== undefined && stitchingOverride !== null && String(stitchingOverride).trim() !== ''
    ? Number(stitchingOverride)
    : null
  const stitching = override !== null && Number.isFinite(override) ? round2(override) : lineSum

  return {
    stitching,
    lineSum,
    total: round2(stitching + (Number(additional) || 0) - (Number(discount) || 0)),
  }
}
