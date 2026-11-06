import { usePage } from '@inertiajs/react'
import type { CompanySummary, OrganizationSummary, PageProps } from '@/types'

export interface CompanyContextValue {
    company: CompanySummary | null
    companyId: number | null
    companies: CompanySummary[]
    organization: OrganizationSummary | null
    isOrganizationAdmin: boolean
}

/**
 * Read the server-resolved active company from Inertia props.
 * This is deliberately a passthrough: the backend remains the source of truth.
 */
export function useCompanyContext(): CompanyContextValue {
    const { props } = usePage()
    const pageProps = props as unknown as PageProps
    const company = pageProps.company ?? null

    return {
        company,
        companyId: company?.id ?? null,
        companies: pageProps.companies ?? [],
        organization: pageProps.organization ?? null,
        isOrganizationAdmin:
            pageProps.organizationAdmin === true ||
            (pageProps.organizations ?? []).some((candidate) => candidate.is_admin === true),
    }
}
