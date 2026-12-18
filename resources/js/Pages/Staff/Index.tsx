import { useMemo, useState } from 'react'
import { router, useForm, usePage } from '@inertiajs/react'
import { Eye, Pencil, Plus, Search, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface SalaryStructure {
  id: number
  monthly_salary: number
  effective_from: string
}

interface StaffRow {
  id: number
  display_name: string
  designation: string | null
  phone: string | null
  email: string | null
  status: string
  joined_on: string | null
  notes: string | null
  user_id: number | null
  contact_id: number | null
  user?: { id: number; name: string; username: string } | null
  contact?: { id: number; name: string; phone: string } | null
  salary_structures?: SalaryStructure[]
}

interface Props {
  staff: StaffRow[]
  balances: Record<number, number>
  meta: { current_page: number; last_page: number; per_page: number; total: number }
  filters: { search: string; status: string | null }
  statuses: string[]
  designations: string[]
  linkableUsers: { id: number; name: string; username: string }[]
  canManage: boolean
}

const selectClass =
  'h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring'

const label = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

/**
 * Free-text designation with suggestions from existing staff.
 *
 * Native <datalist> is inconsistent across browsers (some show nothing on
 * focus, Safari/WebViews barely render it), so the suggestions are a small
 * dropdown while the input stays a plain text field.
 */
function DesignationInput({ value, suggestions, onChange }: {
  value: string
  suggestions: string[]
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const needle = value.trim().toLowerCase()
  const filtered = suggestions
    .filter((suggestion) => suggestion !== value && (needle === '' || suggestion.toLowerCase().includes(needle)))
    .slice(0, 8)

  return (
    <div className="relative">
      <Input
        value={value}
        onChange={(event) => { onChange(event.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        placeholder="Tailor, Cashier, Master..."
        autoComplete="off"
      />
      {open && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 max-h-40 w-full overflow-y-auto rounded-md border border-border bg-background shadow-md">
          {filtered.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              // Keep the input focused so the click is not lost to onBlur.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => { onChange(suggestion); setOpen(false) }}
              className="block w-full px-2.5 py-1.5 text-left text-sm hover:bg-muted"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function StaffIndex() {
  const props = usePage().props as unknown as Props & { flash?: { initial_credentials?: any } }
  const { staff, balances, meta, filters, statuses, designations, linkableUsers, canManage } = props
  const credentials = props.flash?.initial_credentials

  const [search, setSearch] = useState(filters.search || '')
  const [status, setStatus] = useState(filters.status || '')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<StaffRow | null>(null)

  const form = useForm({
    display_name: '',
    phone: '',
    email: '',
    designation: '',
    monthly_salary: '',
    joined_on: '',
    status: 'active',
    notes: '',
    create_login: false,
    login_mode: 'link' as 'link' | 'create',
    user_id: '',
    new_account: { email: '', username: '', role: 'salesman' },
  })

  const applyFilters = (next: { search?: string; status?: string }) => {
    router.get('/staff', {
      search: next.search ?? search,
      status: next.status ?? status,
    }, { preserveState: true, preserveScroll: true, replace: true })
  }

  const openCreate = () => {
    setEditing(null)
    form.reset()
    form.clearErrors()
    setOpen(true)
  }

  const openEdit = (row: StaffRow) => {
    setEditing(row)
    form.setData({
      display_name: row.display_name,
      phone: row.phone || '',
      email: row.email || '',
      designation: row.designation || '',
      monthly_salary: row.salary_structures?.[0]?.monthly_salary ? String(row.salary_structures[0].monthly_salary) : '',
      joined_on: row.joined_on ? row.joined_on.slice(0, 10) : '',
      status: row.status,
      notes: row.notes || '',
      // An existing login is never changed from this form.
      create_login: false,
      login_mode: 'link',
      user_id: '',
      new_account: { email: '', username: '', role: 'salesman' },
    })
    form.clearErrors()
    setOpen(true)
  }

  const submit = () => {
    const options = { preserveScroll: true, onSuccess: () => setOpen(false) }
    if (editing) form.put(`/staff/${editing.id}`, options)
    else form.post('/staff', options)
  }

  const error = (key: string) => (form.errors as Record<string, string>)[key]

  const balanceLabel = (value: number) => {
    if (Math.abs(value) < 0.005) return <span className="text-muted-foreground">Settled</span>
    return value > 0
      ? <span className="text-amber-600">{formatCurrency(value)} to pay</span>
      : <span className="text-emerald-600">{formatCurrency(-value)} to receive</span>
  }

  const salaryOf = (row: StaffRow) => row.salary_structures?.[0]?.monthly_salary ?? null

  const summary = useMemo(() => ({
    people: meta.total,
    withLogin: staff.filter((row) => row.user_id !== null).length,
    payable: Object.values(balances).filter((value) => value > 0).reduce((sum, value) => sum + value, 0),
  }), [staff, balances, meta.total])

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Staff</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Everyone who works with the business, with or without a login account.
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreate} className="gap-1.5">
            <Plus className="size-4" /> Add person
          </Button>
        )}
      </div>

      {credentials && (
        <Card className="border-emerald-200 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/20">
          <CardContent className="space-y-1 p-4 text-xs text-emerald-900 dark:text-emerald-300">
            <p className="text-sm font-semibold">Login account created for {credentials.name}</p>
            <p>Share these once; the password is not stored in plain text.</p>
            <p>Email: <strong>{credentials.email}</strong> · Username: <strong>{credentials.username}</strong> · Password: <code className="rounded bg-white/70 px-1 dark:bg-black/30">{credentials.password}</code></p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">People</p><p className="text-2xl font-semibold tabular-nums">{summary.people}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">With login (this page)</p><p className="text-2xl font-semibold tabular-nums">{summary.withLogin}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total payable</p><p className="text-2xl font-semibold tabular-nums">{formatCurrency(summary.payable)}</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters({ search })}
            placeholder="Search name, phone, designation..."
            className="h-9 w-64 pl-8"
          />
        </div>
        <select className={selectClass + ' w-40'} value={status} onChange={(e) => { setStatus(e.target.value); applyFilters({ status: e.target.value }) }}>
          <option value="">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>

      <Card>
        <CardContent className="p-0">
          {staff.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No staff yet. Add a person to get started.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-4 py-2 font-medium">Designation</th>
                    <th className="px-4 py-2 font-medium">Login</th>
                    <th className="px-4 py-2 font-medium text-right">Monthly salary</th>
                    <th className="px-4 py-2 font-medium text-right">Balance</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((row) => (
                    <tr key={row.id} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-2">
                        <div className="font-medium">{row.display_name}</div>
                        <div className="text-xs text-muted-foreground">{row.phone || row.email || '—'}</div>
                      </td>
                      <td className="px-4 py-2 text-xs text-muted-foreground">{row.designation || '—'}</td>
                      <td className="px-4 py-2">
                        {row.user ? (
                          <Badge variant="outline" className="text-[10px]">{row.user.username}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">No login</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {salaryOf(row) === null ? <span className="text-muted-foreground">—</span> : formatCurrency(salaryOf(row) as number)}
                      </td>
                      <td className="px-4 py-2 text-right text-xs tabular-nums">{balanceLabel(balances[row.id] ?? 0)}</td>
                      <td className="px-4 py-2">
                        <span className={cn(
                          'rounded px-1.5 py-0.5 text-xs',
                          row.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                            : 'bg-muted text-muted-foreground',
                        )}>
                          {label(row.status)}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" className="gap-1" onClick={() => router.visit(`/staff/${row.id}`)}>
                          <Eye className="size-3.5" /> Open
                        </Button>
                        {canManage && (
                          <Button variant="ghost" size="sm" className="gap-1" onClick={() => openEdit(row)}>
                            <Pencil className="size-3.5" /> Edit
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {meta.last_page > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={meta.current_page <= 1} onClick={() => router.get('/staff', { ...filters, page: meta.current_page - 1 }, { preserveState: true })}>Previous</Button>
          <span className="text-xs text-muted-foreground">Page {meta.current_page} of {meta.last_page}</span>
          <Button variant="outline" size="sm" disabled={meta.current_page >= meta.last_page} onClick={() => router.get('/staff', { ...filters, page: meta.current_page + 1 }, { preserveState: true })}>Next</Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="size-4" /> {editing ? 'Edit person' : 'Add person'}
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
            {/* Every error is visible, even for a field inside a collapsed section. */}
            {Object.keys(form.errors).length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/20 dark:text-red-300">
                {Object.entries(form.errors).map(([key, message]) => (
                  <p key={key}><span className="font-medium">{key.replace(/_/g, ' ')}:</span> {message}</p>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs text-muted-foreground">Name *</label>
                <Input value={form.data.display_name} onChange={(e) => form.setData('display_name', e.target.value)} placeholder="Full name" />
                {error('display_name') && <p className="text-xs text-red-500">{error('display_name')}</p>}
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Phone</label>
                <Input value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Email</label>
                <Input value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Designation</label>
                <DesignationInput
                  value={form.data.designation}
                  suggestions={designations}
                  onChange={(value) => form.setData('designation', value)}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Monthly salary</label>
                <Input type="number" min="0" value={form.data.monthly_salary} onChange={(e) => form.setData('monthly_salary', e.target.value)} placeholder="Leave empty if paid per job" />
              </div>
            </div>

            <div className="rounded-lg border border-border p-3 space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.data.create_login}
                  disabled={editing !== null && editing.user_id !== null}
                  onChange={(e) => form.setData('create_login', e.target.checked)}
                  className="size-4 rounded border-input accent-primary"
                />
                Create a login account for this person
              </label>

              {editing?.user_id && (
                <p className="text-xs text-muted-foreground">
                  Already linked to @{editing.user?.username}. Manage it in Settings → Login Accounts &amp; Access.
                </p>
              )}

              {form.data.create_login && !(editing?.user_id) && (
                <div className="space-y-2">
                  <div className="flex gap-3 text-sm">
                    <label className="flex items-center gap-1.5">
                      <input type="radio" checked={form.data.login_mode === 'link'} onChange={() => form.setData('login_mode', 'link')} className="accent-primary" />
                      Link an existing account
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="radio" checked={form.data.login_mode === 'create'} onChange={() => form.setData('login_mode', 'create')} className="accent-primary" />
                      Create a new account
                    </label>
                  </div>

                  {form.data.login_mode === 'link' ? (
                    <div>
                      <select className={selectClass} value={form.data.user_id} onChange={(e) => form.setData('user_id', e.target.value)}>
                        <option value="">Choose an account...</option>
                        {linkableUsers.map((user) => <option key={user.id} value={user.id}>{user.name} ({user.username})</option>)}
                      </select>
                      {error('user_id') && <p className="text-xs text-red-500">{error('user_id')}</p>}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="col-span-2">
                        <label className="text-xs text-muted-foreground">Account email</label>
                        <Input value={form.data.new_account.email} onChange={(e) => form.setData('new_account', { ...form.data.new_account, email: e.target.value })} />
                        {error('new_account.email') && <p className="text-xs text-red-500">{error('new_account.email')}</p>}
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Username (optional)</label>
                        <Input value={form.data.new_account.username} onChange={(e) => form.setData('new_account', { ...form.data.new_account, username: e.target.value })} />
                        {error('new_account.username') && <p className="text-xs text-red-500">{error('new_account.username')}</p>}
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Access level</label>
                        <select className={selectClass} value={form.data.new_account.role} onChange={(e) => form.setData('new_account', { ...form.data.new_account, role: e.target.value })}>
                          <option value="salesman">Salesman</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <details className="rounded-lg border border-border p-3">
              <summary className="cursor-pointer text-sm font-medium">More details</summary>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground">Joined on</label>
                  <Input type="date" value={form.data.joined_on} onChange={(e) => form.setData('joined_on', e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Status</label>
                  <select className={selectClass} value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                    {statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-muted-foreground">Notes</label>
                  <textarea
                    className="w-full rounded-md border border-input bg-background p-2 text-sm outline-none focus:border-ring"
                    rows={2}
                    value={form.data.notes}
                    onChange={(e) => form.setData('notes', e.target.value)}
                  />
                </div>
              </div>
            </details>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={submit} disabled={form.processing}>{editing ? 'Save changes' : 'Add person'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
