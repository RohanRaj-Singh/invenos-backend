import { Head, router, usePage } from '@inertiajs/react'
import { Building2, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useState } from 'react'

export default function PlatformCompaniesPage() {
  const { props } = usePage<any>()
  const companies = props.companies
  const [search, setSearch] = useState(props.filters?.search ?? '')
  const rows = companies?.data ?? []

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    router.get('/platform/companies', { search }, { preserveState: true, replace: true })
  }

  return (
    <>
      <Head title="Companies" />
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
            <Building2 className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Companies</h1>
            <p className="text-sm text-muted-foreground">All companies across organizations.</p>
          </div>
        </div>

        <form onSubmit={submit} className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies…"
            className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm"
          />
        </form>

        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Company</th>
                  <th className="px-4 py-2 font-medium">Organization</th>
                  <th className="px-4 py-2 font-medium">Members</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((company: any) => (
                  <tr key={company.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{company.name}</div>
                      <div className="text-xs text-muted-foreground">{company.code}</div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{company.organization?.name ?? '—'}</td>
                    <td className="px-4 py-3 tabular-nums">{company.members_count}</td>
                    <td className="px-4 py-3"><Badge variant="outline">{company.status}</Badge></td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No companies found.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {companies?.last_page > 1 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Page {companies.current_page} of {companies.last_page}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled={companies.current_page <= 1} onClick={() => router.get('/platform/companies', { search, page: companies.current_page - 1 })}>Prev</Button>
              <Button variant="outline" size="sm" disabled={companies.current_page >= companies.last_page} onClick={() => router.get('/platform/companies', { search, page: companies.current_page + 1 })}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
