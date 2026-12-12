import { Head } from '@inertiajs/react'
import { OrderForm, type EditOrderInitial } from '@/features/stitching/OrderForm'
import type {
  CustomerOption,
  GarmentType,
  StatusOption,
  StitchingDefaults,
} from '@/features/stitching/types'

interface EditOrderPageProps {
  order: EditOrderInitial
  garmentTypes: GarmentType[]
  defaults: StitchingDefaults
  paymentMethods: string[]
  priorities: StatusOption[]
  recentCustomers: CustomerOption[]
  lookupUrl: string
  profilesLookupUrl: string
  customerCreateUrl: string
}

export default function EditStitchingOrderPage({ order, ...props }: EditOrderPageProps) {
  return (
    <>
      <Head title={`Edit ${order.order_number}`} />
      <OrderForm mode="edit" initial={order} {...props} />
    </>
  )
}
