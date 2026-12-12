export interface MeasurementField {
  id: number
  code: string
  label: string
  unit: string
  help_text?: string | null
  is_required: boolean
  sort_order: number
}

export interface GarmentType {
  id: number
  name: string
  fields: MeasurementField[]
}

export interface ManagedMeasurementField extends MeasurementField {
  is_active: boolean
}

export interface ManagedGarmentType {
  id: number
  name: string
  code: string | null
  catalog_key: string | null
  description: string | null
  is_active: boolean
  sort_order: number
  fields: ManagedMeasurementField[]
}

export interface CatalogTemplate {
  key: string
  name: string
  category: string
  category_label: string
  description: string
  field_count: number
  unit: string
  installed: boolean
  conflict: boolean
  garment_type_id: number | null
}

export interface CustomerOption {
  id: number
  name: string
  phone: string
}

export interface ProfileOption {
  id: number
  name: string
  garment_type_id: number
  garment_type_name?: string | null
  unit: string
  measurements: Record<string, string | number>
}

export interface MeasurementSnapshotRow {
  field_id: number
  code: string
  label: string
  unit: string
  value: string
}

export interface OrderItemState {
  garment_type_id: number | ''
  garment_name?: string
  quantity: number
  unit_price: string
  additional_charges: string
  discount_amount: string
  measurement_profile_id: number | null
  measurements: Record<number, string>
  fabric_description: string
  design_notes: string
  item_notes: string
  save_profile_name: string
  snapshot?: MeasurementSnapshotRow[]
}

export interface OrderItemDetail {
  id: number
  garment_type_id: number
  garment_name: string
  quantity: number
  unit_price: string
  additional_charges: string
  discount_amount: string
  line_total: string
  measurement_profile_id: number | null
  measurements: MeasurementSnapshotRow[]
  fabric_description: string | null
  design_notes: string | null
  item_notes: string | null
}

export interface OrderSummary {
  id: number
  order_number: string
  customer_name: string
  order_date: string | null
  expected_delivery_date: string | null
  production_status: string
  production_status_label?: string
  payment_status: string
  total_amount: string
  outstanding_balance: string
  items_count?: number
}

export interface OrderDetail extends OrderSummary {
  contact_id: number | null
  customer_phone: string | null
  tailor_id: number | null
  tailor_name: string | null
  tailor_assigned_at: string | null
  tailor_notes: string | null
  priority: string
  stitching_charges: string
  stitching_charges_override?: string | null
  additional_charges: string
  discount: string
  paid_amount: string
  customer_instructions: string | null
  internal_notes: string | null
  terms_snapshot: string | null
  items: OrderItemDetail[]
  contact: { id: number; name: string; phone: string | null; address: string | null } | null
  tailor: { id: number; name: string } | null
  created_at: string
  delivered_at?: string | null
  cancelled_at?: string | null
  cancellation_reason?: string | null
}

export interface PaymentRow {
  id: number
  date: string | null
  type: string
  direction: 'in' | 'out'
  amount: string
  method: string
  reference: string | null
  description: string | null
  created_by: string | null
  collected_by: string | null
  reversed_at: string | null
  reversal_of_id: number | null
}

export interface TailorOption {
  id: number
  name: string
}

export interface OrderEvent {
  id: number
  type: string
  from_value: string | null
  to_value: string | null
  meta: Record<string, unknown> | null
  notes: string | null
  created_at: string
  user: { id: number; name: string } | null
}

export interface PreviousOrder {
  id: number
  order_number: string
  order_date: string | null
  production_status: string
  production_status_label?: string
  payment_status: string
  total_amount: string
}

export interface ProfileSummary {
  id: number
  name: string
  garment_type_name?: string | null
  unit: string
}

export interface MeasurementProfileRow {
  id: number
  name: string
  unit: string
  measurements: Record<string, string>
  notes: string | null
  contact: { id: number; name: string; phone: string } | null
  garment_type: { id: number; name: string } | null
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}

export interface StatusOption {
  value: string
  label: string
}

export interface StitchingDefaults {
  unit: string
  stitching_charge: string
}
