import { Head } from '@inertiajs/react'
import { OrderForm } from '@/features/stitching/OrderForm'
import type {
  CustomerOption,
  GarmentType,
  StatusOption,
  StitchingDefaults,
} from '@/features/stitching/types'

interface CreateOrderPageProps {
  garmentTypes: GarmentType[]
  defaults: StitchingDefaults
  paymentMethods: string[]
  priorities: StatusOption[]
  recentCustomers: CustomerOption[]
  lookupUrl: string
  profilesLookupUrl: string
  customerCreateUrl: string
}

export default function CreateStitchingOrderPage(props: CreateOrderPageProps) {
  return (
    <>
      <Head title="New Stitching Order" />
      <OrderForm mode="create" {...props} />
    </>
  )
}
