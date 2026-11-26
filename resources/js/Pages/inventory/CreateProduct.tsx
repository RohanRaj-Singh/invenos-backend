import { usePage } from '@inertiajs/react'
import ProductForm from './components/ProductForm'

export default function CreateProductPage() {
  const { props } = usePage()
  const categories = (props as any).categories || []
  const generatedSku = (props as any).generated_sku as string | undefined
  const catalogMode = (props as any).catalogMode === true
  const basePath = (props as any).basePath as string | undefined

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <ProductForm
        mode="create"
        categories={categories}
        generatedSku={generatedSku}
        catalogMode={catalogMode}
        basePath={basePath}
      />
    </div>
  )
}
