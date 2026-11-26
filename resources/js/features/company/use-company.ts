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
    const companies = pageProps.companies ?? []
    const rawCompany = pageProps.company ?? null
    const company = rawCompany
        ? {
              ...rawCompany,
              organization:
                  (rawCompany as any).organization ??
                  companies.find((candidate) => candidate.id === rawCompany.id)?.organization ??
                  pageProps.organization ??
                  { id: 0, name: '', code: '' },
          }
        : null

    return {
        company,
        companyId: company?.id ?? null,
        companies,
        organization: pageProps.organization ?? null,
        isOrganizationAdmin:
            pageProps.organizationAdmin === true ||
            (pageProps.organizations ?? []).some((candidate) => candidate.is_admin === true),
    }
}
