import { Head, Link, router, useForm, usePage } from '@inertiajs/react'
import { KeyRound, Mail, Settings2, Trash2, UserPlus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { useState } from 'react'

interface Employee {
  id: number
  name: string
  username: string
  email: string
  role: string
  status: string
  max_discount_pct: number | null
  joined_at: string | null
  commission_rules: number
  is_self: boolean
}

export default function EmployeesPage() {
  const { props } = usePage<any>()
  const employees: Employee[] = props.employees ?? []
  const invitations = props.invitations ?? []
  const roles = props.roles ?? []
  const statuses: string[] = props.statuses ?? []
  const company = props.company

  const form = useForm<{ email: string; role: string }>({ email: '', role: 'salesman' })
  const [error, setError] = useState<string | null>(null)
  const [passwordEmployee, setPasswordEmployee] = useState<Employee | null>(null)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [savingPassword, setSavingPassword] = useState(false)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const openPassword = (employee: Employee) => {
    setPasswordEmployee(employee)
    setPassword('')
    setPasswordError(null)
  }

  const savePassword = (event: React.FormEvent) => {
    event.preventDefault()
    if (!passwordEmployee) return

    setPasswordError(null)
    setSavingPassword(true)

    router.post(`/company/employees/${passwordEmployee.id}/password`, { password }, {
      preserveScroll: true,
      onSuccess: () => {
        setPasswordEmployee(null)
        setPassword('')
      },
      onError: (errors) => setPasswordError(Object.values(errors)[0] ?? 'Could not update the password.'),
      onFinish: () => setSavingPassword(false),
    })
  }

  const visible = employees.filter((employee) => {
    const matchesSearch = search.trim() === ''
      || `${employee.name} ${employee.email} ${employee.username}`.toLowerCase().includes(search.toLowerCase())
    const isAdminRole = employee.role === 'admin' || employee.role === 'manager'
    const matchesRole = roleFilter === 'all' || (roleFilter === 'admin' ? isAdminRole : !isAdminRole)
    const matchesStatus = statusFilter === 'all' || employee.status === statusFilter

    return matchesSearch && matchesRole && matchesStatus
  })

  const invite = (event: React.FormEvent) => {
    event.preventDefault()
    form.post('/company/employees', { preserveScroll: true, onSuccess: () => form.reset(), onError: (e) => setError(Object.values(e)[0] ?? 'Could not invite') })
  }

  return (
    <>
      <Head title="Users & Employees" />
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Link href="/company/settings" className="hover:text-foreground">Settings</Link>
          <span>/</span>
          <span className="text-foreground">Employees &amp; Access</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
            <UserPlus className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Users &amp; Employees</h1>
            <p className="text-sm text-muted-foreground">People with access to {company?.name}.</p>
          </div>
        </div>

        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Invite an employee</h2>
            <form onSubmit={invite} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={form.data.email}
                onChange={(e) => form.setData('email', e.target.value)}
                placeholder="employee@example.com"
                className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <select
                value={form.data.role}
                onChange={(e) => form.setData('role', e.target.value)}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                {roles.map((role: any) => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </select>
              <Button type="submit" disabled={form.processing} className="gap-1.5">
                <Mail className="size-4" /> Send invite
              </Button>
            </form>
            {error && <p className="text-xs text-red-500">{error}</p>}
            {form.errors.email && <p className="text-xs text-red-500">{form.errors.email}</p>}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employees…"
            className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
          />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm">
            <option value="all">All roles</option>
            <option value="admin">Admin</option>
            <option value="salesman">Salesman</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="revoked">Revoked</option>
          </select>
        </div>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Employee</th>
                  <th className="px-4 py-2 font-medium">Role</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Discount</th>
                  <th className="px-4 py-2 font-medium">Commission</th>
                  <th className="px-4 py-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((employee) => (
                  <tr key={employee.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{employee.name}{employee.is_self && <span className="ml-1 text-xs text-muted-foreground">(you)</span>}</div>
                      <div className="text-xs text-muted-foreground">{employee.email} · @{employee.username}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        defaultValue={employee.role === 'manager' || employee.role === 'admin' ? 'admin' : 'salesman'}
                        disabled={employee.is_self}
                        onChange={(e) => router.put(`/company/employees/${employee.id}`, { role: e.target.value }, { preserveScroll: true })}
                        className="h-8 rounded-lg border border-input bg-background px-2 text-xs disabled:opacity-50"
                      >
                        <option value="admin">Admin</option>
                        <option value="salesman">Salesman</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{employee.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {employee.max_discount_pct === null ? '—' : `${employee.max_discount_pct}%`}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {employee.commission_rules > 0 ? `${employee.commission_rules} rule(s)` : 'None'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {!employee.is_self && (
                          <Button variant="outline" size="sm" className="gap-1" onClick={() => router.visit(`/company/employees/${employee.id}/capabilities`)}>
                            <Settings2 className="size-3.5" /> Capabilities
                          </Button>
                        )}
                        {!employee.is_self && (
                          <Button variant="outline" size="sm" className="gap-1" onClick={() => openPassword(employee)}>
                            <KeyRound className="size-3.5" /> Set password
                          </Button>
                        )}
                        {!employee.is_self && (employee.status !== 'suspended' ? (
                          <Button variant="outline" size="sm" onClick={() => router.put(`/company/employees/${employee.id}`, { status: 'suspended' }, { preserveScroll: true })}>Suspend</Button>
                        ) : (
                          <Button variant="outline" size="sm" onClick={() => router.put(`/company/employees/${employee.id}`, { status: 'active' }, { preserveScroll: true })}>Activate</Button>
                        ))}
                        {!employee.is_self && (
                          <Button variant="outline" size="sm" className="text-red-600" onClick={() => router.delete(`/company/employees/${employee.id}`, { preserveScroll: true })}>
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">{employees.length === 0 ? 'No employees yet.' : 'No employees match these filters.'}</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {invitations.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <h2 className="mb-2 text-sm font-semibold">Pending invitations</h2>
              <div className="divide-y divide-border">
                {invitations.map((invitation: any) => (
                  <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span>{invitation.email}</span>
                    <span className="text-xs text-muted-foreground">{invitation.company_role} · expires {invitation.expires_at}</span>
                    <span className="flex gap-1">
                      <Button variant="outline" size="sm" onClick={() => router.post(`/company/invitations/${invitation.id}/resend`, {}, { preserveScroll: true })}>Resend</Button>
                      <Button variant="outline" size="sm" className="text-red-600" onClick={() => router.post(`/company/invitations/${invitation.id}/revoke`, {}, { preserveScroll: true })}>Revoke</Button>
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={passwordEmployee !== null} onOpenChange={(open) => { if (!open) setPasswordEmployee(null) }}>
        <DialogContent className="sm:max-w-sm">
          <form onSubmit={savePassword} className="space-y-4 p-1">
            <div>
              <h2 className="text-base font-semibold">Set password</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                New password for {passwordEmployee?.name}. Minimum 4 characters.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium">New password</label>
              <input
                type="password"
                autoFocus
                required
                minLength={4}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
              />
              {passwordError && <p className="mt-1 text-xs text-red-500">{passwordError}</p>}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPasswordEmployee(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingPassword || password.length < 4}>
                {savingPassword ? 'Saving…' : 'Save password'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
