import { useMemo, useState } from 'react'
import { Head, router, useForm, usePage } from '@inertiajs/react'
import {
    Activity,
    ArrowRight,
    Building2,
    Check,
    Package,
    Pencil,
    Plus,
    Search,
    Settings2,
    ShieldCheck,
    UserCog,
    Users,
    X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { clearCompanyScopedClientState } from '@/features/company/client-state'
import type { BusinessTypeOption, PageProps } from '@/types'

interface CompanyMember {
    id: number
    name: string
    username: string
    role: string
}

interface ManagedCompany {
    id: number
    name: string
    code: string
    legal_name: string | null
    status: 'active' | 'inactive'
    business_type: string
    business_type_label: string
    can_change_business_type: boolean
    is_member: boolean
    my_role: string | null
    is_current: boolean
    members: CompanyMember[]
}

interface UserOption {
    id: number
    name: string
    username: string
    role: string
    active: boolean
}

interface RoleOption {
    value: string
    label: string
}

interface HubProps {
    organization: { id: number; name: string; code: string } | null
    accessibleOrganizations: { id: number; name: string; code: string }[]
    canCreateOrganization: boolean
    canSelectOrganization: boolean
    managedCompanies: ManagedCompany[]
    users: UserOption[]
    roles: RoleOption[]
    businessTypes: BusinessTypeOption[]
    currentCompanyId: number | null
    canCreateCompany: boolean
    canManageCompanyAccess: boolean
    canUseSystem: boolean
}

interface MemberSelection {
    user_id: number
    role: string
}

const roleLabel = (value: string) => {
    if (value === 'admin') return 'Administrator'
    if (value === 'manager') return 'Manager'
    if (value === 'cashier') return 'Cashier'

    return value
}

export default function WorkspaceHubPage() {
    const { props } = usePage()
    const page = props as unknown as PageProps & HubProps

    const [editing, setEditing] = useState<ManagedCompany | null>(null)
    const [showCompanyForm, setShowCompanyForm] = useState(false)
    const [showOrganizationForm, setShowOrganizationForm] = useState(false)
    const [accessCompany, setAccessCompany] = useState<ManagedCompany | null>(null)

    const organizationForm = useForm<{ name: string; code: string }>({ name: '', code: '' })

    const companyForm = useForm<{
        name: string
        code: string
        legal_name: string
        status: 'active' | 'inactive'
        business_type: string
    }>({ name: '', code: '', legal_name: '', status: 'active', business_type: 'retail' })

    const memberForm = useForm<{ members: MemberSelection[] }>({ members: [] })

    const companies = page.managedCompanies ?? []
    const currentCompany = companies.find((company) => company.id === page.currentCompanyId) ?? null
    const [companySearch, setCompanySearch] = useState('')
    const filteredCompanies = useMemo(() => {
        const query = companySearch.trim().toLowerCase()
        if (!query) return companies
        return companies.filter((company) =>
            `${company.name} ${company.code} ${company.legal_name ?? ''}`.toLowerCase().includes(query),
        )
    }, [companies, companySearch])

    const selectedRoles = useMemo(
        () => new Map(memberForm.data.members.map((member) => [member.user_id, member.role])),
        [memberForm.data.members],
    )

    const isPlatformAdmin = page.canUseSystem === true

    const openCompany = (companyId: number) => {
        clearCompanyScopedClientState()
        router.post('/company/switch', { company_id: companyId })
    }

    const startOrganization = () => {
        organizationForm.setData({ name: '', code: '' })
        organizationForm.clearErrors()
        setShowOrganizationForm(true)
    }

    const submitOrganization = (event: React.FormEvent) => {
        event.preventDefault()
        organizationForm.post('/workspace/organization', {
            preserveScroll: true,
            onSuccess: () => {
                setShowOrganizationForm(false)
                organizationForm.reset()
            },
        })
    }

    const startCreate = () => {
        setEditing(null)
        companyForm.setData({ name: '', code: '', legal_name: '', status: 'active', business_type: 'retail' })
        companyForm.clearErrors()
        setShowCompanyForm(true)
    }

    const startEdit = (company: ManagedCompany) => {
        setEditing(company)
        companyForm.setData({
            name: company.name,
            code: company.code,
            legal_name: company.legal_name ?? '',
            status: company.status,
            business_type: company.business_type,
        })
        companyForm.clearErrors()
        setShowCompanyForm(true)
    }

    const closeCompanyForm = () => {
        setEditing(null)
        setShowCompanyForm(false)
        companyForm.clearErrors()
    }

    const submitCompany = (event: React.FormEvent) => {
        event.preventDefault()

        if (editing) {
            companyForm.put(`/organization/companies/${editing.id}`, {
                preserveScroll: true,
                onSuccess: closeCompanyForm,
            })
            return
        }

        companyForm.post('/organization/companies', {
            preserveScroll: true,
            onSuccess: closeCompanyForm,
        })
    }

    const openAccess = (company: ManagedCompany) => {
        setAccessCompany(company)
        memberForm.setData({
            members: company.members.map((member) => ({ user_id: member.id, role: member.role })),
        })
        memberForm.clearErrors()
    }

    const toggleMember = (userId: number) => {
        const existing = memberForm.data.members.find((member) => member.user_id === userId)

        memberForm.setData(
            'members',
            existing
                ? memberForm.data.members.filter((member) => member.user_id !== userId)
                : [...memberForm.data.members, { user_id: userId, role: 'cashier' }],
        )
    }

    const setMemberRole = (userId: number, role: string) => {
        memberForm.setData(
            'members',
            memberForm.data.members.map((member) =>
                member.user_id === userId ? { ...member, role } : member,
            ),
        )
    }

    const submitAccess = (event: React.FormEvent) => {
        event.preventDefault()
        if (!accessCompany) return

        memberForm.post(`/organization/companies/${accessCompany.id}/members`, {
            preserveScroll: true,
            onSuccess: () => setAccessCompany(null),
        })
    }

    return (
        <>
            <Head title="Workspace" />
            <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                            <Building2 className="size-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {page.organization?.name ?? 'Set up your business'}
                            </h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {!page.organization
                                    ? 'Create your business, then add your first company.'
                                    : companies.length === 0
                                      ? 'No companies yet.'
                                      : `${companies.length} ${companies.length === 1 ? 'company' : 'companies'}`}
                                {currentCompany ? ` · working in ${currentCompany.name}` : ''}
                            </p>
                        </div>
                    </div>

                    {page.canCreateCompany && (
                        <Button className="w-full gap-2 sm:w-auto" onClick={startCreate}>
                            <Plus className="size-4" />
                            New company
                        </Button>
                    )}
                </div>

                {!page.organization ? (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                            <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
                                <Building2 className="size-5 text-muted-foreground" />
                            </div>

                            {page.canCreateOrganization ? (
                                <>
                                    <div className="space-y-1">
                                        <h2 className="text-sm font-semibold">Create your business</h2>
                                        <p className="max-w-md text-sm text-muted-foreground">
                                            An organization is your business. You will add your first company next.
                                        </p>
                                    </div>
                                    <Button className="gap-2" onClick={startOrganization}>
                                        <Plus className="size-4" />
                                        Create business
                                    </Button>
                                </>
                            ) : page.canSelectOrganization ? (
                                <>
                                    <div className="space-y-1">
                                        <h2 className="text-sm font-semibold">Choose a business</h2>
                                        <p className="max-w-md text-sm text-muted-foreground">
                                            You have access to more than one business. Choose one to continue.
                                        </p>
                                    </div>
                                    <Button className="gap-2" onClick={() => router.visit('/organization/select')}>
                                        <ArrowRight className="size-4" />
                                        Choose business
                                    </Button>
                                </>
                            ) : (
                                <div className="space-y-1">
                                    <h2 className="text-sm font-semibold">No business access yet</h2>
                                    <p className="max-w-md text-sm text-muted-foreground">
                                        Ask an administrator to invite you to a business.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ) : companies.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                            <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
                                <Building2 className="size-5 text-muted-foreground" />
                            </div>

                            {page.canCreateCompany ? (
                                <>
                                    <div className="space-y-1">
                                        <h2 className="text-sm font-semibold">Create your first company</h2>
                                        <p className="max-w-md text-sm text-muted-foreground">
                                            Your business is ready. Add a company to enter the operational workspace.
                                        </p>
                                    </div>
                                    <Button className="gap-2" onClick={startCreate}>
                                        <Plus className="size-4" />
                                        Create company
                                    </Button>
                                </>
                            ) : (
                                <div className="space-y-1">
                                    <h2 className="text-sm font-semibold">No company access yet</h2>
                                    <p className="max-w-md text-sm text-muted-foreground">
                                        Ask your business administrator to give you access to a company.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-3">
                        {companies.length > 4 && (
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    value={companySearch}
                                    onChange={(event) => setCompanySearch(event.target.value)}
                                    placeholder="Search companies by name or code..."
                                    aria-label="Search companies"
                                    className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-9 text-sm outline-none transition-colors focus:border-ring focus:ring-1 focus:ring-ring/30"
                                />
                                {companySearch && (
                                    <button
                                        type="button"
                                        onClick={() => setCompanySearch('')}
                                        aria-label="Clear company search"
                                        className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                    >
                                        <X className="size-4" />
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {filteredCompanies.map((company) => (
                            <Card key={company.id} size="sm">
                                <CardContent className="flex h-full flex-col gap-4 p-4">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <h2 className="truncate text-sm font-semibold">{company.name}</h2>
                                            {company.is_current && (
                                                <Badge variant="outline" className="text-[10px]">
                                                    <Check className="mr-0.5 size-3" /> Current
                                                </Badge>
                                            )}
                                            {company.status === 'inactive' && (
                                                <Badge variant="outline" className="border-amber-200 text-[10px] text-amber-700">
                                                    Inactive
                                                </Badge>
                                            )}
                                            <Badge variant="secondary" className="hidden text-[10px] sm:inline-flex">
                                                {company.business_type_label}
                                            </Badge>
                                            {company.my_role && (
                                                <span className="text-[10px] text-muted-foreground">
                                                    You: {roleLabel(company.my_role)}
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                            {company.code}
                                            {company.legal_name && (
                                                <span className="hidden sm:inline"> · {company.legal_name}</span>
                                            )}
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {company.members.length}{' '}
                                            {company.members.length === 1 ? 'person' : 'people'} with access
                                        </p>
                                    </div>

                                    <div className="mt-auto flex flex-wrap items-center gap-2">
                                        <Button
                                            size="sm"
                                            className="w-full gap-1.5 sm:w-auto"
                                            onClick={() => openCompany(company.id)}
                                            disabled={!company.is_member}
                                        >
                                            {company.is_current ? 'Continue' : 'Open'}
                                            <ArrowRight className="size-3.5" />
                                        </Button>

                                        {page.canManageCompanyAccess && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="flex-1 gap-1.5 sm:flex-none"
                                                onClick={() => openAccess(company)}
                                            >
                                                <UserCog className="size-3.5" />
                                                Access
                                            </Button>
                                        )}

                                        {page.canCreateCompany && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="flex-1 gap-1.5 sm:flex-none"
                                                onClick={() => startEdit(company)}
                                            >
                                                <Pencil className="size-3.5" />
                                                Edit
                                            </Button>
                                        )}
                                    </div>

                                    {company.members.length > 0 && (
                                        <div className="hidden flex-wrap gap-1 sm:flex">
                                            {company.members.slice(0, 4).map((member) => (
                                                <Badge key={member.id} variant="secondary" className="text-[10px]">
                                                    {member.name}
                                                </Badge>
                                            ))}
                                            {company.members.length > 4 && (
                                                <Badge variant="secondary" className="text-[10px]">
                                                    +{company.members.length - 4}
                                                </Badge>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                        </div>

                        {filteredCompanies.length === 0 && (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                No companies match "{companySearch.trim()}".
                            </p>
                        )}
                    </div>
                )}

                <section className="space-y-2">
                    <h2 className="text-sm font-semibold">Manage</h2>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {page.organizationAdmin && (
                            <HubLink
                                icon={<Users className="size-4" />}
                                label="Team"
                                description="People and access"
                                href="/organization/members"
                            />
                        )}
                        {page.catalogManage && (
                            <HubLink
                                icon={<Package className="size-4" />}
                                label="Products"
                                description="Shared catalog"
                                href="/workspace/catalog/products"
                            />
                        )}
                        {page.organizationAdmin && (
                            <HubLink
                                icon={<Activity className="size-4" />}
                                label="Activity"
                                description="Recent changes"
                                href="/organization/audit"
                            />
                        )}
                        {page.organizationAdmin && (
                            <HubLink
                                icon={<Settings2 className="size-4" />}
                                label="Business details"
                                description="Name, currency, contact"
                                href="/organization"
                            />
                        )}
                    </div>
                </section>

                {/* Installation-level tools only. Company-scoped things like the
                    recycle bin and receipt settings live in the company ERP. */}
                {isPlatformAdmin && (
                    <section className="space-y-2">
                        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                            <ShieldCheck className="size-3.5 text-muted-foreground" />
                            System
                        </h2>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            <HubLink icon={<ShieldCheck className="size-4" />} label="System" description="Administration and maintenance" href="/settings" />
                        </div>
                    </section>
                )}
            </div>

            <Dialog open={showOrganizationForm} onOpenChange={setShowOrganizationForm}>
                <DialogContent className="sm:max-w-md">
                    <form onSubmit={submitOrganization} className="space-y-4 p-1">
                        <div>
                            <h2 className="text-base font-semibold">Create your business</h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                This is your organization. You can add your first company immediately after.
                            </p>
                        </div>

                        <Field label="Business name" htmlFor="organization-name" error={organizationForm.errors.name}>
                            <Input
                                id="organization-name"
                                value={organizationForm.data.name}
                                onChange={(event) => organizationForm.setData('name', event.target.value)}
                                placeholder="e.g. Invenos Retail"
                                autoFocus
                            />
                        </Field>

                        <Field label="Short code (optional)" htmlFor="organization-code" error={organizationForm.errors.code}>
                            <Input
                                id="organization-code"
                                value={organizationForm.data.code}
                                onChange={(event) => organizationForm.setData('code', event.target.value.toUpperCase())}
                                placeholder="Generated from the name if empty"
                                className="font-mono"
                            />
                        </Field>

                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setShowOrganizationForm(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={organizationForm.processing} className="gap-2">
                                <Plus className="size-4" />
                                {organizationForm.processing ? 'Creating…' : 'Create business'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={showCompanyForm} onOpenChange={(open) => { if (!open) closeCompanyForm() }}>
                <DialogContent className="sm:max-w-lg">
                    <form onSubmit={submitCompany} className="space-y-4 p-1">
                        <div>
                            <h2 className="text-base font-semibold">
                                {editing ? 'Edit company' : 'New company'}
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {editing
                                    ? 'Update this company’s details.'
                                    : 'Create a company and become its first administrator.'}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field label="Name" htmlFor="company-name" error={companyForm.errors.name}>
                                <Input
                                    id="company-name"
                                    value={companyForm.data.name}
                                    onChange={(event) => companyForm.setData('name', event.target.value)}
                                    placeholder="e.g. Lahore Retail"
                                />
                            </Field>

                            <Field label="Short code" htmlFor="company-code" error={companyForm.errors.code}>
                                <Input
                                    id="company-code"
                                    value={companyForm.data.code}
                                    onChange={(event) => companyForm.setData('code', event.target.value.toUpperCase())}
                                    placeholder="e.g. LHR"
                                    className="font-mono"
                                />
                            </Field>

                            <Field label="Legal name (optional)" htmlFor="company-legal-name" error={companyForm.errors.legal_name}>
                                <Input
                                    id="company-legal-name"
                                    value={companyForm.data.legal_name}
                                    onChange={(event) => companyForm.setData('legal_name', event.target.value)}
                                    placeholder="Registered legal name"
                                />
                            </Field>

                            {editing && (
                                <Field label="Status" htmlFor="company-status" error={companyForm.errors.status}>
                                    <select
                                        id="company-status"
                                        value={companyForm.data.status}
                                        onChange={(event) => companyForm.setData('status', event.target.value as 'active' | 'inactive')}
                                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </Field>
                            )}

                            <Field label="Business type" htmlFor="company-business-type" error={companyForm.errors.business_type}>
                                <select
                                    id="company-business-type"
                                    value={companyForm.data.business_type}
                                    onChange={(event) => companyForm.setData('business_type', event.target.value)}
                                    disabled={!!editing && !editing.can_change_business_type}
                                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring disabled:opacity-50"
                                >
                                    {page.businessTypes.map((type) => (
                                        <option key={type.value} value={type.value}>{type.label}</option>
                                    ))}
                                </select>
                                {!!editing && !editing.can_change_business_type && (
                                    <p className="mt-1 text-[11px] text-muted-foreground">
                                        Business type is locked after operational documents exist.
                                    </p>
                                )}
                            </Field>
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={closeCompanyForm}>
                                <X className="size-4" /> Cancel
                            </Button>
                            <Button type="submit" disabled={companyForm.processing}>
                                {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
                                {editing ? 'Save changes' : 'Create company'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={accessCompany !== null} onOpenChange={(open) => { if (!open) setAccessCompany(null) }}>
                <DialogContent className="sm:max-w-lg">
                    {accessCompany && (
                        <form onSubmit={submitAccess} className="space-y-4 p-1">
                            <div>
                                <h2 className="text-base font-semibold">
                                    Who can access {accessCompany.name}
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Choose who can use this company and what they can do.
                                </p>
                            </div>

                            <div className="max-h-[22rem] divide-y divide-border overflow-y-auto rounded-lg border border-border">
                                {page.users.length === 0 && (
                                    <p className="p-4 text-xs text-muted-foreground">
                                        Invite people to the business first, then give them company access.
                                    </p>
                                )}

                                {page.users.map((user) => {
                                    const selectedRole = selectedRoles.get(user.id)

                                    return (
                                        <div key={user.id} className="flex items-center gap-3 p-3">
                                            <label className="flex min-w-0 flex-1 items-center gap-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedRole !== undefined}
                                                    onChange={() => toggleMember(user.id)}
                                                    className="size-4 rounded border-input accent-primary"
                                                />
                                                <span className="min-w-0">
                                                    <span className="block truncate text-sm font-medium">{user.name}</span>
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        @{user.username}
                                                        {!user.active && ' · inactive'}
                                                    </span>
                                                </span>
                                            </label>

                                            <select
                                                value={selectedRole ?? 'cashier'}
                                                onChange={(event) => setMemberRole(user.id, event.target.value)}
                                                disabled={selectedRole === undefined}
                                                aria-label={`Role for ${user.name}`}
                                                className="h-8 w-28 shrink-0 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-40"
                                            >
                                                {page.roles.map((role) => (
                                                    <option key={role.value} value={role.value}>
                                                        {roleLabel(role.value)}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )
                                })}
                            </div>

                            {memberForm.errors.members && (
                                <p className="text-xs text-red-500">{memberForm.errors.members}</p>
                            )}

                            <p className="text-xs text-muted-foreground">
                                Each company needs at least one administrator.
                            </p>

                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setAccessCompany(null)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={memberForm.processing}>
                                    Save access
                                </Button>
                            </div>
                        </form>
                    )}
                </DialogContent>
            </Dialog>
        </>
    )
}

function HubLink({
    icon,
    label,
    description,
    href,
}: {
    icon: React.ReactNode
    label: string
    description: string
    href: string
}) {
    return (
        <button
            type="button"
            onClick={() => router.visit(href)}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-ring hover:bg-muted/40"
        >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                {icon}
            </span>
            <span className="min-w-0">
                <span className="block truncate text-xs font-medium">{label}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{description}</span>
            </span>
        </button>
    )
}

function Field({
    label,
    htmlFor,
    error,
    children,
}: {
    label: string
    htmlFor: string
    error?: string
    children: React.ReactNode
}) {
    return (
        <div>
            <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium">
                {label}
            </label>
            {children}
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    )
}
