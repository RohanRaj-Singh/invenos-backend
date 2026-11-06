import { useMemo, useState } from 'react'
import { router, useForm, usePage } from '@inertiajs/react'
import { Building2, Check, Pencil, Plus, Settings2, UserCog, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { clearCompanyScopedClientState } from '@/features/company/client-state'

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
  is_member: boolean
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

interface AdminOrganization {
  id: number
  name: string
  code: string
}

interface CompanyManagementProps {
  organization: AdminOrganization
  managedCompanies: ManagedCompany[]
  users: UserOption[]
  roles: RoleOption[]
  currentCompanyId: number | null
}

interface MemberSelection {
  user_id: number
  role: string
}

const businessRoleLabel = (value: string) => {
  if (value === 'admin') return 'Administrator'
  if (value === 'manager') return 'Manager'
  if (value === 'cashier') return 'Cashier'

  return value
}

export default function CompaniesPage() {
  const { props } = usePage()
  const page = props as unknown as CompanyManagementProps
  const [editingId, setEditingId] = useState<number | null>(null)
  const [managingId, setManagingId] = useState<number | null>(null)
  const [showCompanyForm, setShowCompanyForm] = useState(false)

  const companyForm = useForm<{
    name: string
    code: string
    legal_name: string
    status: 'active' | 'inactive'
  }>({
    name: '',
    code: '',
    legal_name: '',
    status: 'active',
  })

  const memberForm = useForm<{ members: MemberSelection[] }>({ members: [] })

  const managingCompany = useMemo(
    () => page.managedCompanies.find((company) => company.id === managingId) ?? null,
    [page.managedCompanies, managingId],
  )

  const selectedRoles = useMemo(() => {
    return new Map(memberForm.data.members.map((member) => [member.user_id, member.role]))
  }, [memberForm.data.members])

  const resetCompanyForm = () => {
    setEditingId(null)
    setShowCompanyForm(false)
    companyForm.setData({ name: '', code: '', legal_name: '', status: 'active' })
    companyForm.clearErrors()
  }

  const startEdit = (company: ManagedCompany) => {
    setEditingId(company.id)
    setShowCompanyForm(true)
    companyForm.setData({
      name: company.name,
      code: company.code,
      legal_name: company.legal_name ?? '',
      status: company.status,
    })
    companyForm.clearErrors()
  }

  const submitCompany = (event: React.FormEvent) => {
    event.preventDefault()

    if (editingId !== null) {
      companyForm.put(`/organization/companies/${editingId}`, {
        preserveScroll: true,
        onSuccess: resetCompanyForm,
      })
      return
    }

    companyForm.post('/organization/companies', {
      preserveScroll: true,
      onSuccess: resetCompanyForm,
    })
  }

  const openMembers = (company: ManagedCompany) => {
    setManagingId(company.id)
    memberForm.setData({
      members: company.members.map((member) => ({
        user_id: member.id,
        role: member.role,
      })),
    })
    memberForm.clearErrors()
  }

  const toggleMember = (userId: number) => {
    const existing = memberForm.data.members.find((member) => member.user_id === userId)

    if (existing) {
      memberForm.setData(
        'members',
        memberForm.data.members.filter((member) => member.user_id !== userId),
      )
      return
    }

    memberForm.setData('members', [
      ...memberForm.data.members,
      { user_id: userId, role: 'cashier' },
    ])
  }

  const setMemberRole = (userId: number, role: string) => {
    memberForm.setData(
      'members',
      memberForm.data.members.map((member) =>
        member.user_id === userId ? { ...member, role } : member,
      ),
    )
  }

  const submitMembers = (event: React.FormEvent) => {
    event.preventDefault()

    if (managingId === null) return

    memberForm.post(`/organization/companies/${managingId}/members`, {
      preserveScroll: true,
      onSuccess: () => setManagingId(null),
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10">
            <Building2 className="size-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Businesses</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Manage the businesses in {page.organization.name}.
            </p>
          </div>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => router.visit('/organization')}>
          <Settings2 className="size-4" />
          Group settings
        </Button>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Your businesses</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Open a business or manage who can access it.
            </p>
          </div>
          {!showCompanyForm && (
            <Button className="gap-2" onClick={() => setShowCompanyForm(true)}>
              <Plus className="size-4" />
              Add business
            </Button>
          )}
        </div>

        {showCompanyForm && (
          <Card>
            <CardContent className="space-y-4 p-5">
              <div>
                <h3 className="text-sm font-semibold">
                  {editingId === null ? 'Add business' : 'Edit business'}
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {editingId === null
                    ? 'Create a business and become its first administrator.'
                    : 'Update the business details.'}
                </p>
              </div>

              <form onSubmit={submitCompany} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium">Name</label>
                    <Input
                      value={companyForm.data.name}
                      onChange={(event) => companyForm.setData('name', event.target.value)}
                      placeholder="e.g. Lahore Retail"
                      aria-invalid={!!companyForm.errors.name}
                    />
                    {companyForm.errors.name && (
                      <p className="mt-1 text-xs text-red-500">{companyForm.errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium">Short code</label>
                    <Input
                      value={companyForm.data.code}
                      onChange={(event) => companyForm.setData('code', event.target.value.toUpperCase())}
                      placeholder="e.g. LHR"
                      aria-invalid={!!companyForm.errors.code}
                    />
                    {companyForm.errors.code && (
                      <p className="mt-1 text-xs text-red-500">{companyForm.errors.code}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium">Legal name (optional)</label>
                    <Input
                      value={companyForm.data.legal_name}
                      onChange={(event) => companyForm.setData('legal_name', event.target.value)}
                      placeholder="Registered legal name"
                      aria-invalid={!!companyForm.errors.legal_name}
                    />
                    {companyForm.errors.legal_name && (
                      <p className="mt-1 text-xs text-red-500">{companyForm.errors.legal_name}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium">Status</label>
                    <select
                      value={companyForm.data.status}
                      onChange={(event) =>
                        companyForm.setData('status', event.target.value as 'active' | 'inactive')
                      }
                      className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                    {companyForm.errors.status && (
                      <p className="mt-1 text-xs text-red-500">{companyForm.errors.status}</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={resetCompanyForm}>
                    <X className="size-4" />
                    Cancel
                  </Button>
                  <Button type="submit" disabled={companyForm.processing}>
                    {editingId === null ? <Plus className="size-4" /> : <Pencil className="size-4" />}
                    {editingId === null ? 'Create business' : 'Save changes'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {page.managedCompanies.length === 0 ? (
          !showCompanyForm && (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <p className="text-sm text-muted-foreground">No businesses yet.</p>
                <Button onClick={() => setShowCompanyForm(true)}>Add your first business</Button>
              </CardContent>
            </Card>
          )
        ) : (
          <div className="space-y-3">
            {page.managedCompanies.map((company) => (
              <Card key={company.id} size="sm">
                <CardContent className="space-y-4 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold">{company.name}</h3>
                        {company.is_current && (
                          <Badge variant="outline" className="text-[10px]">
                            <Check className="mr-0.5 size-3" />
                            Current
                          </Badge>
                        )}
                        {company.status === 'inactive' && (
                          <Badge variant="outline" className="border-amber-200 text-[10px] text-amber-700">
                            Inactive
                          </Badge>
                        )}
                      </div>
                      {company.legal_name && (
                        <p className="mt-1 text-xs text-muted-foreground">{company.legal_name}</p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {company.members.length} {company.members.length === 1 ? 'person' : 'people'} with access
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {company.is_member && !company.is_current && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => router.post(
                            '/company/switch',
                            { company_id: company.id },
                            { onSuccess: () => clearCompanyScopedClientState() },
                          )}
                        >
                          Open business
                        </Button>
                      )}
                      <Button type="button" variant="outline" size="sm" onClick={() => startEdit(company)}>
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => openMembers(company)}>
                        <UserCog className="size-3.5" />
                        Manage access
                      </Button>
                    </div>
                  </div>

                  {company.members.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {company.members.map((member) => (
                        <Badge key={member.id} variant="secondary" className="text-[10px]">
                          {member.name} · {businessRoleLabel(member.role)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {managingCompany && (
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold">
              People with access to {managingCompany.name}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Choose who can use this business and what they can do.
            </p>
          </div>

          <Card>
            <CardContent className="p-5">
              <form onSubmit={submitMembers} className="space-y-4">
                <div className="divide-y divide-border rounded-lg border border-border">
                  {page.users.map((user) => {
                    const selectedRole = selectedRoles.get(user.id)

                    return (
                      <div key={user.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <label className="flex min-w-0 items-center gap-3">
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
                          className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring disabled:opacity-40 sm:w-44"
                          aria-label={`Business role for ${user.name}`}
                        >
                          {page.roles.map((role) => (
                            <option key={role.value} value={role.value}>
                              {businessRoleLabel(role.value)}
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
                  Each business needs at least one administrator.
                </p>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setManagingId(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={memberForm.processing}>
                    Save access
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  )
}
