import { Head, router, usePage } from '@inertiajs/react'
import { Search, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useState } from 'react'

export default function PlatformUsersPage() {
  const { props } = usePage<any>()
  const users = props.users
  const [search, setSearch] = useState(props.filters?.search ?? '')
  const rows = users?.data ?? []

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    router.get('/platform/users', { search }, { preserveState: true, replace: true })
  }

  return (
    <>
      <Head title="Users" />
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
            <Users className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Users</h1>
            <p className="text-sm text-muted-foreground">Global user directory and memberships.</p>
          </div>
        </div>

        <form onSubmit={submit} className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users…"
            className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm"
          />
        </form>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">User</th>
                  <th className="px-4 py-2 font-medium">Organizations</th>
                  <th className="px-4 py-2 font-medium">Companies</th>
                  <th className="px-4 py-2 font-medium">Role</th>
                  <th className="px-4 py-2 font-medium text-right">Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((user: any) => (
                  <tr key={user.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{user.name}</div>
                      <div className="text-xs text-muted-foreground">{user.email} · @{user.username}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{user.organizations_count}</td>
                    <td className="px-4 py-3 tabular-nums">{user.companies_count}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {user.is_platform_admin && <Badge variant="outline">Super Admin</Badge>}
                        {!user.active && <Badge variant="secondary">Inactive</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (user.active && !window.confirm(`Deactivate ${user.name}? They will be signed out and unable to log in.`)) return
                          router.put(`/platform/users/${user.id}`, { active: !user.active }, { preserveScroll: true })
                        }}
                      >
                        {user.active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No users found.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {users?.last_page > 1 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Page {users.current_page} of {users.last_page}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled={users.current_page <= 1} onClick={() => router.get('/platform/users', { search, page: users.current_page - 1 })}>Prev</Button>
              <Button variant="outline" size="sm" disabled={users.current_page >= users.last_page} onClick={() => router.get('/platform/users', { search, page: users.current_page + 1 })}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
