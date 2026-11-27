import { usePage } from '@inertiajs/react'

/** Business + receipt settings shared by HandleInertiaRequests. */
export function useBusinessSettings() {
  const { props } = usePage<any>()
  const shared = (props as any)?.settings

  return {
    business: shared?.business ?? {},
    receipt: shared?.receipt ?? {},
  }
}

export type BusinessSettingsShape = Record<string, any>
