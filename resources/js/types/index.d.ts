export interface OrganizationSummary {
    id: number;
    name: string;
    code: string;
}

export interface OrganizationMembershipSummary extends OrganizationSummary {
    role?: string | null;
    is_admin: boolean;
}

export interface CompanySummary {
    id: number;
    name: string;
    code: string;
    status: 'active' | 'inactive';
    business_type: string;
    business_type_label: string;
    organization: OrganizationSummary;
}

export interface BusinessTypeOption {
    value: string;
    label: string;
    description: string;
}

export interface User {
    id: number;
    name: string;
    username?: string;
    email: string;
    email_verified_at?: string;
    role?: string;
    active?: boolean;
    is_platform_admin?: boolean;
}

export interface FlashMessages {
    success?: string;
    error?: string;
    warning?: string;
    info?: string;
    invitation_url?: string;
}

export type PermissionMap = Record<string, Record<string, boolean>>;

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User | null;
    };
    company: CompanySummary | null;
    organization: OrganizationSummary | null;
    organizations: OrganizationMembershipSummary[];
    organizationAdmin: boolean;
    organizationRole?: string | null;
    companyRole?: string | null;
    organizationPermissions: string[];
    companies: CompanySummary[];
    permissions: PermissionMap;
    catalogManage: boolean;
    capabilities: string[];
    companyCapabilities: string[];
    settings?: Record<string, unknown>;
    flash: FlashMessages;
};
